import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ref, onValue, push, update } from 'firebase/database';
import {
  Menu,
  ArrowLeft,
  Send,
  Loader2,
  Users,
  Mail,
  CircleDot,
  Search
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { generateToken } from '../lib/newsletterUtils';
import { getSavedGoogleToken } from '../lib/savedCredentials';

const SEND_API = 'https://api0utmail-test-email.vercel.app';
const APP_ORIGIN = typeof window !== 'undefined' ? window.location.origin : 'https://app.0utmail.com';

const DotPattern = () => (
  <div
    className="pointer-events-none absolute inset-0 z-0 opacity-[0.4]"
    style={{
      backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.15) 1px, transparent 0)`,
      backgroundSize: '24px 24px',
    }}
  />
);

export default function NewsletterSend({ onMenuClick }) {
  const { userData } = useAuth();
  const apiKey = userData?.apiKey;

  const [newsletters, setNewsletters] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [subscribers, setSubscribers] = useState([]);
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState('');
  const [sendForm, setSendForm] = useState({
    subject: '',
    html: '<p>Write your update here</p>',
  });

  useEffect(() => {
    if (!apiKey) return;
    const listRef = ref(db, `newsletters/${apiKey}`);
    return onValue(listRef, (snapshot) => {
      const data = snapshot.val();
      if (!data) {
        setNewsletters([]);
        setSelectedId('');
        return;
      }
      const entries = Object.entries(data)
        .map(([id, value]) => ({ id, ...value }))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setNewsletters(entries);
      if (!selectedId && entries[0]) {
        setSelectedId(entries[0].id);
      }
    });
  }, [apiKey, selectedId]);

  useEffect(() => {
    if (!apiKey || !selectedId) {
      setSubscribers([]);
      return;
    }
    const subRef = ref(db, `newsletterSubscribers/${apiKey}/${selectedId}`);
    return onValue(subRef, (snapshot) => {
      const data = snapshot.val();
      if (!data) {
        setSubscribers([]);
        return;
      }
      const entries = Object.entries(data)
        .map(([id, value]) => ({ id, ...value }))
        .sort((a, b) => new Date(b.subscribedAt || 0) - new Date(a.subscribedAt || 0));
      setSubscribers(entries);
    });
  }, [apiKey, selectedId]);

  const selectedNewsletter = useMemo(
    () => newsletters.find((n) => n.id === selectedId) || null,
    [newsletters, selectedId]
  );

  const totalSubscribers = subscribers.length;

  const ensureSubscriberToken = useCallback(async (subscriber) => {
    if (subscriber.unsubscribeToken) return subscriber.unsubscribeToken;
    const newToken = generateToken();
    try {
      await update(ref(db, `newsletterSubscribers/${apiKey}/${selectedId}/${subscriber.id}`), {
        unsubscribeToken: newToken,
      });
    } catch (err) {
      console.error('Failed to persist unsubscribe token', err);
    }
    return newToken;
  }, [apiKey, selectedId]);

  const buildEmailHtml = (content, unsubscribeUrl, newsletter) => `<!doctype html>
<html><body style="font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;background:#0b0a0a;color:#f4f2f2;margin:0;padding:32px;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background:#141212;border-radius:16px;padding:32px;border:1px solid #1f1b1b;">
    <tr>
      <td style="padding-bottom:24px;border-bottom:1px solid #1f1b1b;">
        <span style="font-size:12px;letter-spacing:0.3em;text-transform:uppercase;color:#bbb;">${newsletter.title || 'Newsletter'}</span>
      </td>
    </tr>
    <tr>
      <td style="padding:32px 0;line-height:1.6;color:#e8e5e5;">
        ${content}
      </td>
    </tr>
    <tr>
      <td style="padding-top:24px;border-top:1px solid #1f1b1b;font-size:12px;color:#9f9999;">
        Powered by 0utmail · <a href="${unsubscribeUrl}" style="color:${newsletter.accentColor || '#f97316'};">Unsubscribe</a>
      </td>
    </tr>
  </table>
</body></html>`;

  const handleSendNewsletter = async () => {
    if (!apiKey) {
      toast.error('Workspace API key missing.');
      return;
    }
    if (!selectedNewsletter) {
      toast.error('Select a newsletter.');
      return;
    }
    if (!totalSubscribers) {
      toast.error('No subscribers yet.');
      return;
    }

    const subject = sendForm.subject.trim();
    const html = sendForm.html.trim();
    if (!subject || !html) {
      toast.error('Subject and body are required.');
      return;
    }

    const savedTokenRaw = getSavedGoogleToken();
    if (!savedTokenRaw) {
      toast.error('Google token missing. Open the Send tab and save your Gmail token first.');
      return;
    }

    setSending(true);
    try {
      let parsedToken;
      try {
        parsedToken = JSON.parse(savedTokenRaw);
      } catch {
        parsedToken = { access_token: savedTokenRaw };
      }

      let successes = 0;
      let failures = 0;

      for (const subscriber of subscribers) {
        if (!subscriber.email) continue;
        const token = await ensureSubscriberToken(subscriber);
        const unsubscribeUrl = `${APP_ORIGIN.replace(/\/$/, '')}/unsubscribe/${apiKey}/${selectedId}/${subscriber.id}/${token}`;
        const finalHtml = buildEmailHtml(html, unsubscribeUrl, selectedNewsletter);

        try {
          const res = await fetch(`${SEND_API}/sendHtml`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              api_key: apiKey,
              google_token: parsedToken,
              subject,
              to: subscriber.email,
              html: finalHtml,
            }),
          });
          if (!res.ok) {
            failures += 1;
            continue;
          }
          successes += 1;
        } catch (err) {
          console.error('Newsletter send failed', err);
          failures += 1;
        }
      }

      const now = new Date().toISOString();
      await push(ref(db, `newsletterSends/${apiKey}/${selectedId}`), {
        subject,
        sentAt: now,
        sentCount: successes,
      });
      await update(ref(db, `newsletters/${apiKey}/${selectedId}`), {
        lastSentAt: now,
        sendCount: (selectedNewsletter.sendCount || 0) + 1,
      });

      const failureText = failures ? ` (${failures} failed)` : '';
      toast.success(`Sent to ${successes} subscriber${successes === 1 ? '' : 's'}${failureText}.`);
      setSendForm({ subject: '', html: '<p>Write your update here</p>' });
    } catch (err) {
      toast.error(err.message || 'Send failed');
    } finally {
      setSending(false);
    }
  };

  const filteredNewsletters = useMemo(() => {
    if (!search) return newsletters;
    const q = search.toLowerCase();
    return newsletters.filter((item) =>
      (item.title || '').toLowerCase().includes(q) ||
      (item.slug || '').toLowerCase().includes(q)
    );
  }, [newsletters, search]);

  const readyToSend = Boolean(selectedNewsletter && sendForm.subject.trim() && sendForm.html.trim() && totalSubscribers);

  return (
    <div className="relative flex flex-col min-w-0 flex-1 min-h-screen bg-background">
      <DotPattern />

      <header className="sticky top-0 z-30 flex h-14 min-h-[52px] items-center justify-between border-b border-border bg-background/80 backdrop-blur-md px-4 md:px-6 shrink-0 pt-[env(safe-area-inset-top)]">
        <div className="flex items-center gap-2">
          <button
            onClick={onMenuClick}
            aria-label="Open menu"
            className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center -ml-1 text-muted-foreground hover:text-foreground transition-colors rounded-md hover:bg-accent touch-manipulation"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link
            to="/newsletter"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={14} /> Back to lists
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild size="sm">
            <Link to="/newsletter">
              Manage
            </Link>
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="px-4 md:px-6 py-6 space-y-6 max-w-4xl mx-auto">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card/80 px-2 py-0.5 text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
              <CircleDot size={10} className="text-green-500" />
              Campaign send
            </span>
            <h1 className="text-2xl md:text-3xl font-semibold text-foreground tracking-tight">
              Launch Newsletter Send
            </h1>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Pick a newsletter, craft your subject, drop in HTML or rich text, and we will send it using your saved Gmail token.
            </p>
          </div>

          <Card className="rounded-lg border border-border bg-card/50 backdrop-blur-sm shadow-sm">
            <CardHeader className="px-4 sm:px-5 py-4 border-b border-border">
              <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
                <Mail size={16} /> Campaign details
              </CardTitle>
              <CardDescription className="text-sm mt-0.5">
                Complete the three required fields to enable sending.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 sm:p-5 space-y-5">
              <div className="space-y-3">
                <label className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Newsletter</label>
                {newsletters.length ? (
                  <div className="space-y-2">
                    <div className="flex gap-2 flex-col sm:flex-row">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" strokeWidth={2} />
                        <input
                          type="text"
                          placeholder="Search by title or slug"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          className="w-full h-10 rounded-md border border-border bg-background pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                        />
                      </div>
                      <select
                        value={selectedId}
                        onChange={(e) => setSelectedId(e.target.value)}
                        className="w-full sm:w-64 h-10 rounded-md border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                      >
                        {filteredNewsletters.map((newsletter) => (
                          <option key={newsletter.id} value={newsletter.id}>
                            {newsletter.title} · /n/{newsletter.slug}
                          </option>
                        ))}
                      </select>
                    </div>
                    {selectedNewsletter && (
                      <div className="text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground">{selectedNewsletter.title}</span>
                        {' · '}
                        {totalSubscribers.toLocaleString()} subscriber{totalSubscribers === 1 ? '' : 's'}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-md border border-dashed border-border/70 bg-muted/20 px-4 py-3 text-sm text-muted-foreground">
                    Create a newsletter in the Lists view first.
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Subject</label>
                <input
                  value={sendForm.subject}
                  onChange={(e) => setSendForm((prev) => ({ ...prev, subject: e.target.value }))}
                  placeholder="Weekly build recap — 0utmail"
                  className="w-full h-10 rounded-md border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Body HTML</label>
                <textarea
                  value={sendForm.html}
                  onChange={(e) => setSendForm((prev) => ({ ...prev, html: e.target.value }))}
                  rows={10}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring font-mono"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider">
                    <Users size={11} />
                    {totalSubscribers.toLocaleString()} recipients
                  </span>
                  <p className="mt-1">Requires saved Gmail token and subscriber list.</p>
                </div>
                <Button onClick={handleSendNewsletter} disabled={!readyToSend || sending} className="gap-2">
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send size={16} />}
                  {sending ? 'Sending…' : selectedNewsletter ? `Send to ${totalSubscribers || 0}` : 'Select a list'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
