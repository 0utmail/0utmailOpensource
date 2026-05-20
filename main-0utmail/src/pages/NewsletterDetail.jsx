import React, { useEffect, useMemo, useState } from 'react';
import { ref, onValue, update, get, remove, set } from 'firebase/database';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Copy,
  Globe,
  Sparkles,
  Loader2,
  Wand2,
  ExternalLink,
  Share2,
  PieChart,
  Users,
  Send,
  BarChart3,
} from 'lucide-react';
import { db } from '../firebase';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { useAuth } from '../contexts/AuthContext';
import { slugify } from '../lib/newsletterUtils';

const APP_ORIGIN = typeof window !== 'undefined' ? window.location.origin : 'https://app.0utmail.com';

const DotPattern = () => (
  <div
    className="pointer-events-none absolute inset-0 z-0 opacity-[0.35]"
    style={{
      backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.18) 1px, transparent 0)`,
      backgroundSize: '22px 22px',
    }}
  />
);

const metricFormatter = (value) =>
  Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(value || 0);

export default function NewsletterDetail({ onMenuClick }) {
  const { id } = useParams();
  const { userData } = useAuth();
  const apiKey = userData?.apiKey;

  const [newsletter, setNewsletter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [subscribers, setSubscribers] = useState([]);
  const [sendLogs, setSendLogs] = useState([]);
  const [editForm, setEditForm] = useState({ title: '', tagline: '', slug: '', heroImage: '', accentColor: '#f97316' });
  const [savingMeta, setSavingMeta] = useState(false);

  useEffect(() => {
    if (!apiKey || !id) return;
    setLoading(true);
    const letterRef = ref(db, `newsletters/${apiKey}/${id}`);
    const unsubscribe = onValue(letterRef, (snap) => {
      setLoading(false);
      if (snap.exists()) {
        const value = snap.val();
        setNewsletter({ id, ...value });
      } else {
        setNewsletter(null);
      }
    });
    return () => unsubscribe();
  }, [apiKey, id]);

  useEffect(() => {
    if (!apiKey || !id) return;
    const subRef = ref(db, `newsletterSubscribers/${apiKey}/${id}`);
    const unsubscribe = onValue(subRef, (snap) => {
      if (!snap.exists()) {
        setSubscribers([]);
        return;
      }
      const entries = Object.entries(snap.val())
        .map(([subId, value]) => ({ id: subId, ...value }))
        .sort((a, b) => new Date(b.subscribedAt || 0) - new Date(a.subscribedAt || 0));
      setSubscribers(entries);
    });
    return () => unsubscribe();
  }, [apiKey, id]);

  useEffect(() => {
    if (!apiKey || !id) return;
    const logRef = ref(db, `newsletterSends/${apiKey}/${id}`);
    const unsubscribe = onValue(logRef, (snap) => {
      if (!snap.exists()) {
        setSendLogs([]);
        return;
      }
      const entries = Object.entries(snap.val())
        .map(([logId, value]) => ({ id: logId, ...value }))
        .sort((a, b) => new Date(b.sentAt || 0) - new Date(a.sentAt || 0));
      setSendLogs(entries);
    });
    return () => unsubscribe();
  }, [apiKey, id]);

  useEffect(() => {
    if (!newsletter) return;
    setEditForm({
      title: newsletter.title || '',
      tagline: newsletter.tagline || '',
      slug: newsletter.slug || '',
      heroImage: newsletter.heroImage || '',
      accentColor: newsletter.accentColor || '#f97316',
    });
  }, [newsletter]);

  const subscriberCount = newsletter?.subscriberCount ?? subscribers.length;
  const newThisWeek = useMemo(() => {
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return subscribers.filter((sub) => new Date(sub.subscribedAt || 0).getTime() >= cutoff).length;
  }, [subscribers]);

  const shareUrl = useMemo(() => {
    if (!newsletter) return '';
    return `${APP_ORIGIN.replace(/\/$/, '')}/n/${newsletter.slug}`;
  }, [newsletter]);

  const sourceBreakdown = useMemo(() => {
    if (!subscribers.length) return [];
    const groups = subscribers.reduce((acc, sub) => {
      const key = (sub.source || 'public').toLowerCase();
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(groups)
      .map(([label, count]) => ({ label: label.replace(/(^|\s)\w/g, (m) => m.toUpperCase()), count, pct: Math.round((count / subscribers.length) * 100) }))
      .sort((a, b) => b.count - a.count);
  }, [subscribers]);

  const lastSend = sendLogs[0];
  const avgRecipients = useMemo(() => {
    if (!sendLogs.length) return 0;
    const total = sendLogs.reduce((acc, log) => acc + (log.sentCount || 0), 0);
    return Math.round(total / sendLogs.length);
  }, [sendLogs]);

  const campaignsThisMonth = useMemo(() => {
    if (!sendLogs.length) return 0;
    const start = new Date();
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    return sendLogs.filter((log) => new Date(log.sentAt || 0) >= start).length;
  }, [sendLogs]);

  const copyShareUrl = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Public URL copied');
    } catch (err) {
      toast.error('Copy failed');
    }
  };

  const handleUpdateMetadata = async () => {
    if (!newsletter || !apiKey) return;
    const title = editForm.title.trim();
    const tagline = editForm.tagline.trim();
    const heroImage = editForm.heroImage.trim();
    const accentColor = editForm.accentColor || '#f97316';
    const nextSlug = slugify(editForm.slug.trim() || title);

    if (!title || !nextSlug) {
      toast.error('Title and slug are required.');
      return;
    }

    setSavingMeta(true);
    try {
      if (nextSlug !== newsletter.slug) {
        const slugRef = ref(db, `newsletterPublicSlugs/${nextSlug}`);
        const slugSnap = await get(slugRef);
        if (slugSnap.exists()) {
          throw new Error('Slug already in use. Pick another.');
        }
      }

      await update(ref(db, `newsletters/${apiKey}/${newsletter.id}`), {
        title,
        tagline,
        heroImage,
        accentColor,
        slug: nextSlug,
      });

      if (nextSlug !== newsletter.slug) {
        await remove(ref(db, `newsletterPublicSlugs/${newsletter.slug}`));
        await set(ref(db, `newsletterPublicSlugs/${nextSlug}`), { apiKey, newsletterId: newsletter.id });
      }

      toast.success('Newsletter updated.');
    } catch (err) {
      toast.error(err.message || 'Failed to update newsletter');
    } finally {
      setSavingMeta(false);
    }
  };

  const disabled = !apiKey || !id;

  return (
    <div className="relative flex flex-col min-h-screen bg-background">
      <DotPattern />
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/80 backdrop-blur-md px-4 md:px-6">
        <div className="flex items-center gap-2">
          <button
            onClick={onMenuClick}
            aria-label="Open menu"
            className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center -ml-1 text-muted-foreground hover:text-foreground transition-colors rounded-md hover:bg-accent"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <Link to="/newsletter" className="text-sm text-muted-foreground flex items-center gap-2">
            <ArrowLeft className="w-4 h-4" /> Back to dashboard
          </Link>
        </div>
        {newsletter && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={copyShareUrl} className="gap-2">
              <Copy className="w-4 h-4" />
              Copy public link
            </Button>
            <Button
              asChild
              size="sm"
              className="gap-2"
              style={{ background: newsletter.accentColor || '#f97316', color: '#050303' }}
            >
              <a href={shareUrl} target="_blank" rel="noreferrer">
                <Globe className="w-4 h-4" /> View page
              </a>
            </Button>
          </div>
        )}
      </header>

      <div className="relative z-10 flex-1 overflow-y-auto">
        <div className="px-4 md:px-6 py-6 space-y-6 max-w-6xl">
          {loading ? (
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading newsletter…
            </div>
          ) : disabled ? (
            <div className="text-sm text-muted-foreground">Workspace context missing.</div>
          ) : !newsletter ? (
            <div className="text-sm text-muted-foreground">Newsletter not found.</div>
          ) : (
            <>
              <section className="space-y-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-[11px] uppercase tracking-[0.35em] text-muted-foreground">
                  <Sparkles size={12} /> Newsletter Detail
                </div>
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h1 className="text-3xl font-semibold tracking-tight text-foreground">{newsletter.title}</h1>
                    <p className="text-sm text-muted-foreground max-w-2xl">{newsletter.tagline}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm" className="gap-2">
                      <Link to="/newsletter">Manage sends</Link>
                    </Button>
                  </div>
                </div>
              </section>

              <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <Card className="border border-border bg-card/60">
                  <CardHeader className="pb-2">
                    <CardDescription className="text-[11px] uppercase tracking-[0.35em] text-muted-foreground">Subscribers</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-semibold text-foreground">{subscriberCount.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground mt-1">+{newThisWeek} this week</p>
                  </CardContent>
                </Card>
                <Card className="border border-border bg-card/60">
                  <CardHeader className="pb-2">
                    <CardDescription className="text-[11px] uppercase tracking-[0.35em] text-muted-foreground">Campaigns</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-semibold text-foreground">{(newsletter.sendCount || sendLogs.length).toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground mt-1">{campaignsThisMonth} this month</p>
                  </CardContent>
                </Card>
                <Card className="border border-border bg-card/60">
                  <CardHeader className="pb-2">
                    <CardDescription className="text-[11px] uppercase tracking-[0.35em] text-muted-foreground">Last send</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-lg font-semibold text-foreground">{lastSend ? new Date(lastSend.sentAt).toLocaleDateString() : 'Not yet'}</p>
                    <p className="text-xs text-muted-foreground mt-1">{lastSend ? `${lastSend.sentCount} recipients` : 'No history'}</p>
                  </CardContent>
                </Card>
                <Card className="border border-border bg-card/60">
                  <CardHeader className="pb-2">
                    <CardDescription className="text-[11px] uppercase tracking-[0.35em] text-muted-foreground">Avg. reach</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-semibold text-foreground">{metricFormatter(avgRecipients)}</p>
                    <p className="text-xs text-muted-foreground mt-1">Recipients per campaign</p>
                  </CardContent>
                </Card>
              </section>

              <div className="grid xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-6">
                <div className="space-y-6">
                  <Card className="border border-border bg-card/70 shadow-sm">
                    <CardHeader className="flex flex-col gap-1">
                      <CardTitle className="flex items-center gap-2 text-base font-semibold">
                        <Wand2 className="w-4 h-4" /> Newsletter metadata
                      </CardTitle>
                      <CardDescription className="text-xs">Edit the public landing page details.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Title</label>
                          <input
                            value={editForm.title}
                            onChange={(e) => setEditForm((prev) => ({ ...prev, title: e.target.value }))}
                            className="w-full h-10 rounded-md border border-border bg-background px-3 text-sm"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Slug</label>
                          <input
                            value={editForm.slug}
                            onChange={(e) => setEditForm((prev) => ({ ...prev, slug: slugify(e.target.value) }))}
                            className="w-full h-10 rounded-md border border-border bg-background px-3 text-sm font-mono"
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Tagline</label>
                        <input
                          value={editForm.tagline}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, tagline: e.target.value }))}
                          className="w-full h-10 rounded-md border border-border bg-background px-3 text-sm"
                        />
                      </div>
                      <div className="grid sm:grid-cols-[3fr_1fr] gap-4">
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Hero image</label>
                          <input
                            value={editForm.heroImage}
                            onChange={(e) => setEditForm((prev) => ({ ...prev, heroImage: e.target.value }))}
                            className="w-full h-10 rounded-md border border-border bg-background px-3 text-sm"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Accent color</label>
                          <input
                            type="color"
                            value={editForm.accentColor}
                            onChange={(e) => setEditForm((prev) => ({ ...prev, accentColor: e.target.value }))}
                            className="w-full h-10 rounded-md border border-border bg-background cursor-pointer"
                          />
                        </div>
                      </div>
                      <div className="rounded-lg border border-dashed border-border bg-background/40 p-4">
                        <p className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2">Live preview</p>
                        <div
                          className="rounded-lg border border-border bg-gradient-to-br from-background to-background/70 p-4 space-y-2"
                          style={{ boxShadow: `0 0 25px ${(editForm.accentColor || '#f97316')}22` }}
                        >
                          <span
                            className="inline-flex items-center gap-2 rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-widest"
                            style={{ color: editForm.accentColor, borderColor: `${editForm.accentColor}55` }}
                          >
                            <Globe size={10} /> Public
                          </span>
                          <h3 className="text-lg font-semibold text-foreground">{editForm.title || 'Your newsletter'}</h3>
                          <p className="text-sm text-muted-foreground">{editForm.tagline || 'This description updates live.'}</p>
                          <div className="h-32 rounded-md border border-border overflow-hidden bg-muted/30">
                            {editForm.heroImage ? (
                              <img src={editForm.heroImage} alt="Hero" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">Hero preview</div>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <Button onClick={handleUpdateMetadata} disabled={savingMeta} className="gap-2">
                          {savingMeta ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                          {savingMeta ? 'Saving…' : 'Save changes'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border border-border bg-card/70">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base font-semibold">
                        <Users className="w-4 h-4" /> Subscriber roster
                      </CardTitle>
                      <CardDescription className="text-xs">Newest opt-ins first</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {subscribers.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No subscribers yet.</p>
                      ) : (
                        <div className="rounded-lg border border-border overflow-hidden">
                          <div className="max-h-72 overflow-y-auto divide-y divide-border">
                            {subscribers.slice(0, 12).map((sub) => (
                              <div key={sub.id} className="px-3 py-2 text-sm flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="font-medium text-foreground truncate">{sub.email}</p>
                                  <p className="text-[11px] uppercase tracking-widest text-muted-foreground">
                                    {sub.name || 'Anonymous'} · {sub.subscribedAt ? new Date(sub.subscribedAt).toLocaleDateString() : 'Unknown'}
                                  </p>
                                </div>
                                <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{sub.source || 'Public'}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                <div className="space-y-6">
                  <Card className="border border-border bg-card/70">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base font-semibold">
                        <Share2 className="w-4 h-4" /> Distribution
                      </CardTitle>
                      <CardDescription className="text-xs">Share or embed the signup page.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Public URL</label>
                        <div className="flex gap-2">
                          <input value={shareUrl} readOnly className="flex-1 h-10 rounded-md border border-border bg-background px-3 text-sm font-mono" />
                          <Button type="button" size="icon" variant="outline" onClick={copyShareUrl}>
                            <Copy className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Embed snippet</label>
                        <textarea
                          readOnly
                          rows={4}
                          className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-mono text-muted-foreground"
                          value={`<iframe src="${shareUrl}" title="0utmail Newsletter" style="width:100%;min-height:420px;border:none;border-radius:16px;"></iframe>`}
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button asChild variant="outline" size="sm" className="gap-2">
                          <a href={shareUrl} target="_blank" rel="noreferrer">
                            <ExternalLink className="w-4 h-4" /> Open landing page
                          </a>
                        </Button>
                        <Button asChild variant="ghost" size="sm" className="gap-2">
                          <Link to="/newsletter">Send campaign</Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border border-border bg-card/70">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base font-semibold">
                        <PieChart className="w-4 h-4" /> Source mix
                      </CardTitle>
                      <CardDescription className="text-xs">Where subscribers joined from</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {sourceBreakdown.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Collect subscribers to see breakdowns.</p>
                      ) : (
                        sourceBreakdown.map((entry) => (
                          <div key={entry.label} className="flex items-center gap-3">
                            <div className="w-10 text-sm font-semibold text-foreground">{entry.pct}%</div>
                            <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{ width: `${entry.pct}%`, background: newsletter.accentColor || '#f97316' }}
                              />
                            </div>
                            <span className="text-xs uppercase tracking-wider text-muted-foreground">{entry.label}</span>
                          </div>
                        ))
                      )}
                    </CardContent>
                  </Card>

                  <Card className="border border-border bg-card/70">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base font-semibold">
                        <BarChart3 className="w-4 h-4" /> Campaign history
                      </CardTitle>
                      <CardDescription className="text-xs">Recent sends</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {sendLogs.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No campaigns yet.</p>
                      ) : (
                        sendLogs.slice(0, 8).map((log) => (
                          <div key={log.id} className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-foreground truncate">{log.subject}</p>
                              <p className="text-[11px] uppercase tracking-widest text-muted-foreground">
                                {log.sentAt ? new Date(log.sentAt).toLocaleString() : 'Unknown'}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-semibold text-foreground">{log.sentCount}</p>
                              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Recipients</p>
                            </div>
                          </div>
                        ))
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
