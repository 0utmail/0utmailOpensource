import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { ref, get, onValue, push } from 'firebase/database';
import {
  Menu, Send, Loader2, Users, FileSpreadsheet, UserPlus,
  Key, FileCode, Type, CircleDot, Check, Save, ChevronDown,
  Zap
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { VariableField } from '../components/VariableEditor';
import {
  getSavedApiKey,
  setSavedApiKey,
  getSavedGoogleToken,
  setSavedGoogleToken,
} from '../lib/savedCredentials';
import { toast } from 'sonner';

const SEND_API = 'https://api0utmail-test-email.vercel.app';
const DotPattern = () => (
  <div
    className="pointer-events-none absolute inset-0 z-0 opacity-[0.4]"
    style={{
      backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.15) 1px, transparent 0)`,
      backgroundSize: '24px 24px',
    }}
  />
);

function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 1) return { columns: [], rows: [] };
  const headers = lines[0].split(',').map((h) => h.trim());
  const rows = lines.slice(1).map((line) => {
    const values = line.split(',').map((v) => v.trim());
    const row = {};
    headers.forEach((h, i) => (row[h] = values[i] ?? ''));
    return row;
  });
  return { columns: headers, rows };
}

export default function SendEmail({ onMenuClick }) {
  const { userData } = useAuth();
  const apiKeyFromAuth = userData?.apiKey ?? '';

  const [audienceSource, setAudienceSource] = useState('presaved');
  const [audiences, setAudiences] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [csvText, setCsvText] = useState('');
  const [csvFile, setCsvFile] = useState(null);
  const [manualEmails, setManualEmails] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [bodyIsHtml, setBodyIsHtml] = useState(false);
  const [sendMode, setSendMode] = useState('separate');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const [savedApiKeyOverride, setSavedApiKeyOverride] = useState('');
  const [savedToken, setSavedToken] = useState('');
  const [credentialsSaved, setCredentialsSaved] = useState(false);

  const effectiveApiKey = savedApiKeyOverride.trim() || apiKeyFromAuth;
  const effectiveToken = savedToken.trim() || '';

  useEffect(() => {
    const savedKey = getSavedApiKey();
    const savedTkn = getSavedGoogleToken();
    setSavedApiKeyOverride(savedKey ?? '');
    setSavedToken(savedTkn ?? '');
  }, []);

  useEffect(() => {
    if (!userData?.apiKey) return;
    const r = ref(db, `audiences/${userData.apiKey}`);
    return onValue(r, (snap) => {
      if (snap.exists()) {
        const data = snap.val();
        setAudiences(
          Object.entries(data).map(([id, v]) => ({ id, ...v }))
        );
      } else setAudiences([]);
    });
  }, [userData?.apiKey]);

  const selectedGroup = audiences.find((a) => a.id === selectedGroupId);
  const contacts = (() => {
    if (audienceSource === 'presaved' && selectedGroup?.contacts) return selectedGroup.contacts;
    if (audienceSource === 'excel' && csvText) {
      const { rows } = parseCSV(csvText);
      return rows.filter((r) => Object.values(r).some((v) => v?.trim()));
    }
    if (audienceSource === 'manual') {
      const emails = manualEmails.split(/[\n,;]+/).map((e) => e.trim()).filter(Boolean);
      return emails.map((email) => ({ Email: email }));
    }
    return [];
  })();

  const variables = (() => {
    if (contacts.length === 0) return [];
    const first = contacts[0];
    return Object.keys(first).filter((k) => k && first.hasOwnProperty(k));
  })();

  const recipientEmails = contacts.map((c) => c.Email || c.email || '').filter(Boolean);
  const costPerMessage = bodyIsHtml ? 5 : 3;
  const estimatedCost =
    recipientEmails.length === 0
      ? 0
      : sendMode === 'together'
      ? costPerMessage
      : recipientEmails.length * costPerMessage;

  const handleSaveCredentials = () => {
    const key = savedApiKeyOverride.trim();
    const token = savedToken.trim();
    if (key) setSavedApiKey(key);
    else setSavedApiKey(null);
    if (token) setSavedGoogleToken(token);
    else setSavedGoogleToken(null);
    setCredentialsSaved(true);
    toast.success('Credentials saved for this device.');
    setTimeout(() => setCredentialsSaved(false), 2000);
  };

  const handleSend = async () => {
    setError('');
    if (!effectiveApiKey) {
      setError('API key is required. Use your workspace key or save one in Credentials.');
      return;
    }
    if (recipientEmails.length === 0) {
      setError('Add at least one recipient (audience group, CSV, or manual list).');
      return;
    }
    if (!subject.trim()) {
      setError('Enter a subject.');
      return;
    }
    const textBody = bodyIsHtml ? '' : (body || '').trim();
    const htmlBody = bodyIsHtml ? (body || '').trim() : '';
    if (!textBody && !htmlBody) {
      setError('Enter email body (plain or HTML).');
      return;
    }

    const payload = {
      api_key: effectiveApiKey,
      subject: subject.trim(),
      text: textBody || undefined,
      html: htmlBody || undefined,
    };
    if (effectiveToken) {
      try {
        payload.google_token = JSON.parse(effectiveToken);
      } catch {
        payload.google_token = { access_token: effectiveToken };
      }
    }

    const endpoint = htmlBody ? `${SEND_API}/sendHtml` : `${SEND_API}/send`;
    const logsRef = userData?.apiKey ? ref(db, `${userData.apiKey}/emails`) : null;
    const now = new Date().toISOString();
    setSending(true);

    try {
      if (sendMode === 'together') {
        payload.to = recipientEmails.join(',');
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (logsRef) {
          await push(logsRef, {
            email: 'Batch (All)',
            status: res.ok ? 'sent' : 'failed',
            addedAt: now,
            source: 'composer',
            subject: subject.trim(),
          });
        }
        if (res.ok) {
          toast.success(`Sent to ${recipientEmails.length} recipient(s).`);
        } else {
          const t = await res.text();
          throw new Error(t || `HTTP ${res.status}`);
        }
      } else {
        let sent = 0;
        for (const contact of contacts) {
          const to = contact.Email || contact.email;
          if (!to) continue;
          let sub = subject.trim();
          let txt = textBody;
          let html = htmlBody;
          Object.entries(contact).forEach(([key, val]) => {
            const regex = new RegExp(`\\{${key}\\}`, 'gi');
            sub = sub.replace(regex, val);
            txt = (txt || '').replace(regex, val);
            html = (html || '').replace(regex, val);
          });
          const body = { ...payload, to, subject: sub, text: txt || undefined, html: html || undefined };
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          });
          if (logsRef) {
            await push(logsRef, {
              email: to,
              status: res.ok ? 'sent' : 'failed',
              addedAt: now,
              source: 'composer',
              subject: sub,
            });
          }
          if (res.ok) sent++;
          else {
            const t = await res.text();
            toast.error(`Failed for ${to}: ${t || res.status}`);
          }
        }
        toast.success(`Sent to ${sent} of ${contacts.length} recipient(s).`);
      }
    } catch (err) {
      setError(err.message || 'Send failed.');
      toast.error(err.message || 'Send failed.');
    } finally {
      setSending(false);
    }
  };

  const handleCsvFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFile(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => setCsvText(ev.target?.result ?? '');
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="relative flex flex-col min-w-0 flex-1 min-h-screen bg-background">
      <DotPattern />

      <header className="sticky top-0 z-30 flex h-14 min-h-[52px] items-center justify-between border-b border-border bg-background/80 backdrop-blur-md px-4 md:px-6 shrink-0 pt-[env(safe-area-inset-top)]">
        <div className="flex items-center gap-2 md:gap-3">
          <button
            onClick={onMenuClick}
            aria-label="Open menu"
            className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center -ml-1 text-muted-foreground hover:text-foreground transition-colors rounded-md hover:bg-accent"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="hidden md:flex items-center gap-2 rounded-md border border-border bg-card/50 px-2.5 py-1">
            <Send size={13} className="text-muted-foreground" strokeWidth={2} />
            <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Send email</span>
          </div>
        </div>
      </header>

      <div className="relative z-10 flex-1 overflow-y-auto min-w-0">
        <div className="px-4 md:px-6 py-6 max-w-4xl mx-auto space-y-6">
          <div>
            <h1 className="text-xl font-semibold text-foreground tracking-tight">Compose</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Send email without a workflow. Use @ to insert variables.</p>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-md border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <Card className="rounded-lg border border-border bg-card/50 backdrop-blur-sm shadow-sm overflow-hidden">
            <CardHeader className="px-4 sm:px-5 py-4 border-b border-border">
              <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Key size={16} strokeWidth={2} />
                Credentials (saved for this device)
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                API key defaults to your workspace. Override and save to reuse the same key and token everywhere.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 sm:p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-medium text-muted-foreground uppercase tracking-wider">API Key</label>
                <input
                  type="password"
                  value={savedApiKeyOverride}
                  onChange={(e) => setSavedApiKeyOverride(e.target.value)}
                  placeholder={apiKeyFromAuth ? `Default: ${apiKeyFromAuth.slice(0, 12)}…` : 'Your Firebase API key'}
                  className="w-full h-9 rounded-md border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Google Token</label>
                <textarea
                  value={savedToken}
                  onChange={(e) => setSavedToken(e.target.value)}
                  placeholder="Paste raw token or JSON: { 'access_token': '...' }"
                  rows={2}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring font-mono resize-none"
                />
              </div>
              <Button type="button" variant="outline" size="sm" onClick={handleSaveCredentials} className="gap-2">
                {credentialsSaved ? <Check size={14} /> : <Save size={14} />}
                {credentialsSaved ? 'Saved' : 'Save credentials'}
              </Button>
            </CardContent>
          </Card>

          <Card className="rounded-lg border border-border bg-card/50 backdrop-blur-sm shadow-sm overflow-hidden">
            <CardHeader className="px-4 sm:px-5 py-4 border-b border-border">
              <CardTitle className="text-sm font-semibold text-foreground">Audience</CardTitle>
              <CardDescription className="text-xs mt-0.5">Choose presaved group, paste/upload CSV, or enter emails manually.</CardDescription>
            </CardHeader>
            <CardContent className="p-4 sm:p-5 space-y-4">
              <div className="flex gap-0.5 p-0.5 rounded-md border border-border bg-muted/30">
                {[
                  { id: 'presaved', label: 'Presaved', icon: Users },
                  { id: 'excel', label: 'Excel / CSV', icon: FileSpreadsheet },
                  { id: 'manual', label: 'Manual', icon: UserPlus },
                ].map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setAudienceSource(id)}
                    className={`flex-1 flex items-center justify-center gap-2 h-9 rounded-md text-xs font-medium transition-colors ${
                      audienceSource === id ? 'bg-background text-foreground border border-border shadow-sm' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Icon size={14} strokeWidth={2} /> {label}
                  </button>
                ))}
              </div>

              {audienceSource === 'presaved' && (
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Group</label>
                  <select
                    value={selectedGroupId}
                    onChange={(e) => setSelectedGroupId(e.target.value)}
                    className="w-full h-9 rounded-md border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    <option value="">Select a group…</option>
                    {audiences.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({(a.contacts || []).length})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {audienceSource === 'excel' && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      accept=".csv,.txt"
                      onChange={handleCsvFile}
                      className="hidden"
                      id="csv-upload"
                    />
                    <Button type="button" variant="outline" size="sm" onClick={() => document.getElementById('csv-upload')?.click()} className="gap-2">
                      <FileSpreadsheet size={14} /> Upload CSV
                    </Button>
                    {csvFile && <span className="text-xs text-muted-foreground">{csvFile}</span>}
                  </div>
                  <textarea
                    value={csvText}
                    onChange={(e) => setCsvText(e.target.value)}
                    placeholder="Or paste CSV here (first line = headers)"
                    rows={6}
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring resize-y"
                  />
                </div>
              )}

              {audienceSource === 'manual' && (
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Emails (comma or newline)</label>
                  <textarea
                    value={manualEmails}
                    onChange={(e) => setManualEmails(e.target.value)}
                    placeholder="one@example.com, two@example.com"
                    rows={3}
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                  />
                </div>
              )}

              {recipientEmails.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  <Zap size={12} className="inline mr-1" />
                  {recipientEmails.length} recipient(s). Variables: {variables.length ? variables.join(', ') : '—'}
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-lg border border-border bg-card/50 backdrop-blur-sm shadow-sm overflow-hidden">
            <CardHeader className="px-4 sm:px-5 py-4 border-b border-border">
              <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Type size={16} strokeWidth={2} />
                Subject & body
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">Type @ to see variable suggestions. Variables show with a green chip in the preview.</CardDescription>
            </CardHeader>
            <CardContent className="p-4 sm:p-5 space-y-5">
              <VariableField
                label="Subject"
                value={subject}
                onChange={setSubject}
                variables={variables}
                placeholder="Email subject…"
              />
              <div className="flex gap-0.5 p-0.5 rounded-md border border-border bg-muted/30 w-fit">
                <button
                  type="button"
                  onClick={() => setBodyIsHtml(false)}
                  className={`flex items-center gap-2 h-8 px-3 rounded text-xs font-medium transition-colors ${!bodyIsHtml ? 'bg-background text-foreground border border-border shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  <Type size={14} /> Plain
                </button>
                <button
                  type="button"
                  onClick={() => setBodyIsHtml(true)}
                  className={`flex items-center gap-2 h-8 px-3 rounded text-xs font-medium transition-colors ${bodyIsHtml ? 'bg-background text-foreground border border-border shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  <FileCode size={14} /> HTML
                </button>
              </div>
              <VariableField
                label={bodyIsHtml ? 'Body (HTML)' : 'Body'}
                value={body}
                onChange={setBody}
                variables={variables}
                multiline
                htmlMode={bodyIsHtml}
                minHeight={200}
                placeholder={bodyIsHtml ? '<p>Hello {Name}, …</p>' : 'Hello {Name}, …'}
              />
            </CardContent>
          </Card>

          <Card className="rounded-lg border border-border bg-card/50 backdrop-blur-sm shadow-sm overflow-hidden">
            <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div className="space-y-2">
                <div>
                  <label className="block text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-2">Send mode</label>
                  <select
                    value={sendMode}
                    onChange={(e) => setSendMode(e.target.value)}
                    className="h-9 rounded-md border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    <option value="separate">Each one alone (personalized with variables)</option>
                    <option value="together">All together (one batch)</option>
                  </select>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Send text (<span className="font-semibold">-3</span> credits) or HTML (<span className="font-semibold">-5</span> credits) instantly.
                </p>
                <p className="text-[11px] text-foreground">
                  Estimated cost:{' '}
                  <span className="font-semibold">
                    {estimatedCost}
                  </span>{' '}
                  credit{estimatedCost === 1 ? '' : 's'}
                  {recipientEmails.length > 0 && (
                    <span className="text-muted-foreground">
                      {' '}
                      ({sendMode === 'together'
                        ? 'batch counted once'
                        : `${recipientEmails.length} × ${costPerMessage}`}
                      )
                    </span>
                  )}
                </p>
              </div>
              <Button onClick={handleSend} disabled={sending} className="gap-2 shrink-0">
                {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                {sending ? 'Sending…' : 'Send email'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
