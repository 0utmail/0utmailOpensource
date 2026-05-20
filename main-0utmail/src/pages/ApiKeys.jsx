import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { ref, onValue } from 'firebase/database';
import {
  Menu, Key, Zap, Copy, Check, Loader2, Send,
  Search, Activity, FileText
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';

const DotPattern = () => (
  <div
    className="pointer-events-none absolute inset-0 z-0 opacity-[0.4]"
    style={{
      backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.15) 1px, transparent 0)`,
      backgroundSize: '24px 24px',
    }}
  />
);

const fmt = (isoString) => {
  if (!isoString) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit'
  }).format(new Date(isoString));
};

const CopyField = ({ label, value }) => {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    if (!value) return;
    navigator.clipboard.writeText(value).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
      <div className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 hover:border-muted-foreground/30 transition-colors">
        <span className="flex-1 text-xs text-foreground truncate font-mono">{value || '—'}</span>
        <button
          onClick={copy}
          className="shrink-0 rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
        >
          {copied ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
        </button>
      </div>
    </div>
  );
};

const StatusBadge = ({ status }) => {
  const map = {
    delivered: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20',
    sent: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20',
    pending: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    failed: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20',
  };
  const label = status || 'sent';
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium border ${map[label] || map.sent}`}>
      <span className="w-1 h-1 rounded-full bg-current" />
      {label}
    </span>
  );
};

export default function ApiKeys({ onMenuClick }) {
  const { userData } = useAuth();
  const [emails, setEmails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'logs'

  useEffect(() => {
    if (!userData?.apiKey) {
      setLoading(false);
      return;
    }
    const r = ref(db, `${userData.apiKey}/emails`);
    return onValue(r, (snap) => {
      const data = snap.val();
      if (data) {
        const list = Object.entries(data)
          .map(([id, v]) => ({ id, ...v }))
          .sort((a, b) => new Date(b.addedAt || 0) - new Date(a.addedAt || 0));
        setEmails(list);
      } else {
        setEmails([]);
      }
      setLoading(false);
    });
  }, [userData?.apiKey]);

  const filteredLogs = emails.filter(
    (e) =>
      !searchQuery ||
      (e.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (e.id || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const credit = userData?.credit ?? 0;
  const usedToday = emails.filter((e) => {
    if (!e.addedAt) return false;
    const d = new Date(e.addedAt).toDateString();
    return d === new Date().toDateString();
  }).length;

  return (
    <div className="relative flex flex-col min-w-0 flex-1 min-h-screen bg-background">
      <DotPattern />

      <header className="sticky top-0 z-30 flex h-14 min-h-[52px] items-center justify-between border-b border-border bg-background/80 backdrop-blur-md px-4 md:px-6 shrink-0 pt-[env(safe-area-inset-top)]">
        <div className="flex items-center gap-2 md:gap-3">
          <button
            onClick={onMenuClick}
            aria-label="Open menu"
            className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center -ml-1 text-muted-foreground hover:text-foreground transition-colors rounded-md hover:bg-accent active:bg-accent touch-manipulation"
          >
            <Menu className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold text-foreground">API Keys</h1>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto min-w-0">
        <div className="px-4 md:px-6 py-6 space-y-6 max-w-4xl">
          {/* API Key + Credit */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="border-border bg-card/50 backdrop-blur-sm rounded-lg border shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Key size={16} strokeWidth={2} />
                  API Key
                </CardTitle>
                <CardDescription>Use this key to authenticate API requests.</CardDescription>
              </CardHeader>
              <CardContent>
                <CopyField label="API Key" value={userData?.apiKey} />
              </CardContent>
            </Card>

            <Card className="border-border bg-card/50 backdrop-blur-sm rounded-lg border shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Zap size={16} strokeWidth={2} className="text-amber-500" />
                  Credits
                </CardTitle>
                <CardDescription>Remaining send credits.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-foreground tabular-nums">
                    {credit.toLocaleString()}
                  </span>
                  <span className="text-sm text-muted-foreground">left</span>
                </div>
                <p className="text-[10px] text-muted-foreground mt-2">
                  {usedToday} sent today
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Use history & logs */}
          <Card className="border-border bg-card/50 backdrop-blur-sm rounded-lg border shadow-sm overflow-hidden">
            <CardHeader className="px-4 sm:px-5 py-4 border-b border-border flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0 gap-3">
              <div className="min-w-0">
                <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
                  <Activity size={18} strokeWidth={2} />
                  Use history & logs
                </CardTitle>
                <CardDescription className="text-sm mt-0.5">
                  {loading ? 'Loading…' : `${emails.length} API calls`}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex gap-0.5 p-0.5 rounded-md border border-border bg-muted/30">
                  {[
                    { id: 'table', label: 'Table', icon: Activity },
                    { id: 'logs', label: 'Logs', icon: FileText },
                  ].map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      onClick={() => setViewMode(id)}
                      className={`flex items-center gap-1.5 min-h-[36px] px-3 rounded text-xs font-medium transition-colors ${
                        viewMode === id
                          ? 'bg-background text-foreground border border-border shadow-sm'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Icon size={14} strokeWidth={2} />
                      {label}
                    </button>
                  ))}
                </div>
                <div className="relative flex items-center">
                  <Search className="absolute left-3 w-4 h-4 text-muted-foreground" strokeWidth={2} />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    type="text"
                    placeholder="Search…"
                    className="h-9 pl-9 pr-3 w-36 sm:w-40 rounded-md border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {loading ? (
                <div className="flex flex-col items-center justify-center h-48 gap-3">
                  <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" strokeWidth={2} />
                  <span className="text-sm text-muted-foreground">Loading logs…</span>
                </div>
              ) : viewMode === 'logs' ? (
                <div className="p-4 font-mono text-xs bg-background/50 border-t border-border overflow-x-auto">
                  {filteredLogs.length > 0 ? (
                    <div className="space-y-1">
                      {filteredLogs.map((entry) => (
                        <div
                          key={entry.id}
                          className="flex flex-wrap items-center gap-x-4 gap-y-1 py-1.5 border-b border-border/50 last:border-0"
                        >
                          <span className="text-muted-foreground shrink-0">
                            [{fmt(entry.addedAt)}]
                          </span>
                          <span className="text-amber-500/90">POST</span>
                          <span className="text-foreground">/send</span>
                          <span className="text-muted-foreground">→</span>
                          <span className="text-foreground font-medium truncate max-w-[200px]">
                            {entry.email || '—'}
                          </span>
                          <StatusBadge status={entry.status || 'sent'} />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground py-8 text-center">
                      {searchQuery ? 'No matching logs.' : 'No API calls yet. Send emails via the API to see logs here.'}
                    </p>
                  )}
                </div>
              ) : filteredLogs.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[400px] text-left">
                    <thead>
                      <tr className="border-b border-border bg-muted/30">
                        <th className="h-10 px-4 sm:px-5 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Time
                        </th>
                        <th className="h-10 px-4 sm:px-5 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Action
                        </th>
                        <th className="h-10 px-4 sm:px-5 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Recipient
                        </th>
                        <th className="h-10 px-4 sm:px-5 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredLogs.map((entry) => (
                        <tr key={entry.id} className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 sm:px-5 py-3 text-xs text-muted-foreground tabular-nums font-mono">
                            {fmt(entry.addedAt)}
                          </td>
                          <td className="px-4 sm:px-5 py-3">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
                              <Send size={12} strokeWidth={2} className="text-muted-foreground" />
                              Send email
                            </span>
                          </td>
                          <td className="px-4 sm:px-5 py-3">
                            <span className="text-xs font-mono text-foreground truncate max-w-[200px] block">
                              {entry.email || '—'}
                            </span>
                          </td>
                          <td className="px-4 sm:px-5 py-3">
                            <StatusBadge status={entry.status || 'sent'} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="px-5 py-3 border-t border-border bg-muted/20">
                    <span className="text-xs text-muted-foreground">
                      {searchQuery
                        ? `${filteredLogs.length} of ${emails.length} records`
                        : `${emails.length} records total`}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-48 gap-4 text-center px-6">
                  <div className="w-12 h-12 rounded-lg bg-muted/50 border border-border flex items-center justify-center">
                    <Activity size={20} className="text-muted-foreground" strokeWidth={2} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground mb-1">
                      {searchQuery ? 'No results found' : 'No API usage yet'}
                    </p>
                    <p className="text-sm text-muted-foreground max-w-sm">
                      {searchQuery
                        ? 'Try a different search.'
                        : 'Use your API key to send emails — activity will appear here.'}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
