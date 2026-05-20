import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { ref, onValue } from 'firebase/database';
import {
  Menu, Plus, MoreHorizontal, Copy, Check,
  Search, LogOut, Zap, Loader2, Send,
  Users, Key, Globe, Mail, CalendarDays,
  ChevronRight, ExternalLink, CircleDot, RefreshCw,
  Bell, Settings, ArrowUpRight, Inbox
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';

// ─── Dot pattern background (Vercel-style) ─────────────────────────────────────
const DotPattern = () => (
  <div
    className="pointer-events-none absolute inset-0 z-0 opacity-[0.4]"
    style={{
      backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.15) 1px, transparent 0)`,
      backgroundSize: '24px 24px',
    }}
  />
);

// ─── Banner images ────────────────────────────────────────────────────────────
const BANNERS = [
  "https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1639322537228-f710d846310a?q=80&w=2832&auto=format&fit=crop",
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (isoString) => {
  if (!isoString) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  }).format(new Date(isoString));
};

const fmtDate = (isoString) => {
  if (!isoString) return '—';
  return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(isoString));
};

const daysSince = (isoString) => {
  if (!isoString) return null;
  return Math.floor((Date.now() - new Date(isoString).getTime()) / 86400000);
};

const getDomain = (email) => {
  const parts = (email || '').split('@');
  return parts.length === 2 ? parts[1].toLowerCase() : 'unknown';
};

// ─── Sub-components ───────────────────────────────────────────────────────────

const CopyField = ({ label, value, mono = true }) => {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    if (!value) return;
    navigator.clipboard.writeText(value).catch(() => { });
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
      <div className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 hover:border-muted-foreground/30 transition-colors">
        <span className={`flex-1 text-xs text-foreground truncate font-mono ${!mono ? 'font-sans' : ''}`}>{value || '—'}</span>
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

// KPI tile — sharp, shadcn-style
const KpiCard = ({ icon: Icon, iconColor, bg, label, value, sub, loading }) => (
  <Card className="border-border bg-card/50 backdrop-blur-sm rounded-lg border shadow-sm hover:shadow-md transition-shadow">
    <CardContent className="p-4 sm:p-5">
      <div className={`w-9 h-9 rounded-md ${bg} flex items-center justify-center mb-3 border border-border/50`}>
        <Icon size={16} className={iconColor} strokeWidth={2} />
      </div>
      {loading ? (
        <div className="space-y-2 animate-pulse">
          <div className="h-6 w-20 bg-muted rounded" />
          <div className="h-3 w-28 bg-muted/50 rounded" />
        </div>
      ) : (
        <>
          <p className="text-xl sm:text-2xl font-semibold text-foreground tracking-tight leading-none mb-1">{value ?? '—'}</p>
          <p className="text-xs text-muted-foreground font-medium">{label}</p>
          {sub && <p className="text-[10px] text-muted-foreground/80 mt-1">{sub}</p>}
        </>
      )}
    </CardContent>
  </Card>
);

// Status badge — sharp
const Badge = ({ status }) => {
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

// Domain row — sharp progress bar
const DomainRow = ({ domain, count, max }) => {
  const pct = max > 0 ? (count / max) * 100 : 0;
  return (
    <div className="flex items-center gap-3 py-2">
      <div className="w-8 h-8 rounded-md bg-muted/50 border border-border flex items-center justify-center shrink-0">
        <Globe size={12} className="text-muted-foreground" strokeWidth={2} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between mb-1">
          <span className="text-xs text-muted-foreground truncate font-mono">{domain}</span>
          <span className="text-xs font-semibold text-foreground ml-2 shrink-0 tabular-nums">{count}</span>
        </div>
        <div className="h-1.5 bg-muted/50 rounded-full overflow-hidden border border-border/30">
          <div
            className="h-full bg-foreground/80 rounded-full transition-all duration-500"
            style={{ width: `${Math.max(pct, 4)}%` }}
          />
        </div>
      </div>
    </div>
  );
};

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function Home({ onMenuClick }) {
  const { userData, logout } = useAuth();

  const [emails, setEmails] = useState([]);
  const [audiences, setAudiences] = useState([]);
  const [loadingEmails, setLoadingEmails] = useState(true);
  const [loadingAudiences, setLoadingAudiences] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [emailTab, setEmailTab] = useState('sent');
  const [activeBanner, setActiveBanner] = useState(0);
  const [showLogout, setShowLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setActiveBanner(b => (b + 1) % BANNERS.length), 6000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!userData?.apiKey) { setLoadingEmails(false); return; }
    const r = ref(db, `${userData.apiKey}/emails`);
    return onValue(r, (snap) => {
      const data = snap.val();
      if (data) {
        const list = Object.entries(data)
          .map(([id, v]) => ({ id, ...v }))
          .sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt));
        setEmails(list);
      } else setEmails([]);
      setLoadingEmails(false);
    });
  }, [userData?.apiKey]);

  useEffect(() => {
    if (!userData?.apiKey) { setLoadingAudiences(false); return; }
    const r = ref(db, `audiences/${userData.apiKey}`);
    return onValue(r, (snap) => {
      const data = snap.val();
      if (data) {
        const list = Object.entries(data).map(([id, v]) => ({ id, ...v }));
        setAudiences(list);
      } else setAudiences([]);
      setLoadingAudiences(false);
    });
  }, [userData?.apiKey]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try { await logout(); } catch { setLoggingOut(false); }
  };

  const uniqueRecipients = new Set(emails.map(e => e.email)).size;
  const domainMap = {};
  emails.forEach(e => {
    const d = getDomain(e.email);
    domainMap[d] = (domainMap[d] || 0) + 1;
  });
  const topDomains = Object.entries(domainMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const maxDomain = topDomains[0]?.[1] || 1;

  const memberDays = daysSince(userData?.createdAt);
  const filteredEmails = emails.filter(e =>
    !searchQuery || (e.email || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <>
      {showLogout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] bg-black/60 backdrop-blur-sm">
          <div className="rounded-lg border border-border bg-card p-6 w-full max-w-sm shadow-xl mx-4">
            <h3 className="text-base font-semibold text-foreground mb-1">Sign out</h3>
            <p className="text-sm text-muted-foreground mb-5">Are you sure you want to sign out?</p>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" size="sm" onClick={() => setShowLogout(false)} disabled={loggingOut}>Cancel</Button>
              <Button size="sm" onClick={handleLogout} disabled={loggingOut} className="min-w-[80px]">
                {loggingOut ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Sign out'}
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="relative flex flex-col min-w-0 flex-1 min-h-screen bg-background">
        <DotPattern />

        {/* Header */}
        <header className="sticky top-0 z-30 flex h-14 min-h-[52px] items-center justify-between border-b border-border bg-background/80 backdrop-blur-md px-4 md:px-6 shrink-0 pt-[env(safe-area-inset-top)]">
          <div className="flex items-center gap-2 md:gap-3">
            <button onClick={onMenuClick} aria-label="Open menu" className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center -ml-1 text-muted-foreground hover:text-foreground transition-colors rounded-md hover:bg-accent active:bg-accent touch-manipulation">
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden md:flex items-center gap-1.5 rounded-md border border-border bg-card/50 px-2.5 py-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[10px] font-medium text-green-600 dark:text-green-400 uppercase tracking-wider">Live</span>
            </div>
          </div>

          <div className="flex items-center gap-0.5 md:gap-1">
            <button className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors touch-manipulation">
              <Bell size={18} strokeWidth={2} />
            </button>
            <button className="min-h-[44px] min-w-[44px] hidden sm:flex items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors touch-manipulation">
              <Settings size={18} strokeWidth={2} />
            </button>
            <div className="h-4 w-px bg-border hidden md:block mx-1" />
            <div className="flex items-center gap-2">
              {userData ? (
                <>
                  <img
                    src={userData.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(userData.owner || 'U')}&background=27272a&color=fff&bold=true`}
                    alt="Avatar"
                    className="w-8 h-8 rounded-md object-cover border border-border"
                    onError={e => { e.target.src = `https://ui-avatars.com/api/?name=U&background=27272a&color=fff`; }}
                  />
                  <span className="hidden md:block text-sm font-medium text-foreground">{userData.owner}</span>
                </>
              ) : (
                <div className="w-8 h-8 rounded-md bg-muted animate-pulse border border-border" />
              )}
              <button
                onClick={() => setShowLogout(true)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors touch-manipulation"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut size={16} strokeWidth={2} />
              </button>
            </div>
          </div>
        </header>

        <div className="flex flex-1 min-h-0 relative z-10">
          {/* Main content */}
          <div className="flex-1 overflow-y-auto min-w-0">
            <div className="px-4 md:px-6 py-6 space-y-6 max-w-5xl">
              {/* Hero / Banner — sharp overlay, no gradient */}
              <div className="relative w-full h-36 sm:h-44 md:h-52 rounded-lg overflow-hidden border border-border">
                {BANNERS.map((src, i) => (
                  <img
                    key={src}
                    src={src}
                    alt=""
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${activeBanner === i ? 'opacity-40' : 'opacity-0'}`}
                  />
                ))}
                {/* Sharp solid overlay — no gradient */}
                <div className="absolute inset-0 bg-background/85" />
                {/* Dot pattern over overlay */}
                <div
                  className="absolute inset-0 opacity-30"
                  style={{
                    backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.3) 1px, transparent 0)`,
                    backgroundSize: '20px 20px',
                  }}
                />

                <div className="absolute inset-0 flex flex-col justify-end p-4 sm:p-6">
                  <div className="flex items-center gap-2 mb-1.5 sm:mb-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card/80 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] font-medium text-muted-foreground uppercase tracking-wider truncate max-w-[200px] sm:max-w-none">
                      <CircleDot size={10} className="text-green-500 shrink-0" strokeWidth={2} />
                      {userData?.owner ? `${userData.owner}'s workspace` : 'Workspace'}
                    </span>
                  </div>
                  <h1 className="text-xl sm:text-2xl md:text-3xl font-semibold text-foreground tracking-tight">Email Dashboard</h1>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-md line-clamp-2 sm:line-clamp-none">
                    {userData?.email || 'Manage your emails and contacts from here.'}
                  </p>
                </div>

                <div className="absolute bottom-4 right-4 flex gap-1.5">
                  {BANNERS.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setActiveBanner(i)}
                      className={`h-1.5 rounded-sm transition-all duration-300 ${activeBanner === i ? 'bg-foreground w-4' : 'bg-muted-foreground/40 w-1.5 hover:bg-muted-foreground/60'}`}
                    />
                  ))}
                </div>
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                <KpiCard
                  icon={Send} bg="bg-blue-500/10" iconColor="text-blue-600 dark:text-blue-400"
                  label="Total sent" value={loadingEmails ? null : emails.length.toLocaleString()}
                  loading={loadingEmails}
                />
                <KpiCard
                  icon={Zap} bg="bg-amber-500/10" iconColor="text-amber-600 dark:text-amber-400"
                  label="Credits left" value={userData?.credit?.toLocaleString() ?? null}
                  loading={!userData}
                />
                <KpiCard
                  icon={Users} bg="bg-emerald-500/10" iconColor="text-emerald-600 dark:text-emerald-400"
                  label="Unique recipients" value={loadingEmails ? null : uniqueRecipients.toLocaleString()}
                  loading={loadingEmails}
                />
                <KpiCard
                  icon={Inbox} bg="bg-violet-500/10" iconColor="text-violet-600 dark:text-violet-400"
                  label="Audience groups" value={loadingAudiences ? null : audiences.length.toLocaleString()}
                  loading={loadingAudiences}
                />
              </div>

              {/* Email Records Table */}
              <Card className="rounded-lg border border-border bg-card/50 backdrop-blur-sm shadow-sm overflow-hidden">
                <CardHeader className="px-4 sm:px-5 py-4 border-b border-border flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0 gap-3 sm:gap-4">
                  <div className="min-w-0">
                    <CardTitle className="text-base font-semibold text-foreground">Email Records</CardTitle>
                    <CardDescription className="text-sm mt-0.5">
                      {loadingEmails ? 'Loading…' : `${emails.length} total emails`}
                    </CardDescription>
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <div className="flex gap-0.5 p-0.5 rounded-md border border-border bg-muted/30 w-full sm:w-auto">
                      {['sent', 'all'].map(t => (
                        <button
                          key={t}
                          onClick={() => setEmailTab(t)}
                          className={`flex-1 sm:flex-none min-h-[40px] sm:h-8 px-3 rounded text-xs font-medium transition-colors touch-manipulation ${emailTab === t ? 'bg-background text-foreground border border-border shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                        >
                          {t === 'sent' ? 'Sent' : 'All'}
                        </button>
                      ))}
                    </div>
                    <div className="relative flex items-center">
                      <Search className="absolute left-3 w-4 h-4 text-muted-foreground" strokeWidth={2} />
                      <input
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        type="text"
                        placeholder="Search emails…"
                        className="h-10 sm:h-9 pl-9 pr-3 w-full sm:w-40 rounded-md border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring touch-manipulation"
                      />
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-0">
                  {loadingEmails ? (
                    <div className="flex flex-col items-center justify-center h-48 gap-3">
                      <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" strokeWidth={2} />
                      <span className="text-sm text-muted-foreground">Loading records…</span>
                    </div>
                  ) : filteredEmails.length > 0 ? (
                    <div className="overflow-x-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
                      <table className="w-full min-w-[400px] sm:min-w-[480px] text-left">
                        <thead>
                          <tr className="border-b border-border bg-muted/30">
                            <th className="h-10 px-4 sm:px-5 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Recipient</th>
                            <th className="h-10 px-3 sm:px-5 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</th>
                            <th className="h-10 px-4 sm:px-5 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Date Sent</th>
                            <th className="h-10 w-10 px-2" />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {filteredEmails.map((email, i) => (
                            <tr
                              key={email.id}
                              className="group hover:bg-muted/30 transition-colors cursor-pointer"
                            >
                              <td className="px-4 sm:px-5 py-3">
                                <div className="flex items-center gap-2 sm:gap-3">
                                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-md bg-muted/80 border border-border flex items-center justify-center shrink-0">
                                    <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase">
                                      {(email.email || '?').charAt(0)}
                                    </span>
                                  </div>
                                  <span className="text-xs sm:text-sm font-medium text-foreground truncate max-w-[120px] sm:max-w-[220px] font-mono">{email.email}</span>
                                </div>
                              </td>
                              <td className="px-3 sm:px-5 py-3">
                                <Badge status={email.status || 'sent'} />
                              </td>
                              <td className="px-4 sm:px-5 py-3 text-right hidden sm:table-cell">
                                <span className="text-xs text-muted-foreground tabular-nums">{fmt(email.addedAt)}</span>
                              </td>
                              <td className="px-3 py-3 text-right">
                                <button className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all touch-manipulation">
                                  <MoreHorizontal size={16} strokeWidth={2} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <div className="px-5 py-3 border-t border-border bg-muted/20">
                        <span className="text-xs text-muted-foreground">
                          {searchQuery ? `${filteredEmails.length} of ${emails.length} records` : `${emails.length} records total`}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-48 gap-4 text-center px-6">
                      <div className="w-12 h-12 rounded-lg bg-muted/50 border border-border flex items-center justify-center">
                        <Send size={20} className="text-muted-foreground" strokeWidth={2} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground mb-1">
                          {searchQuery ? 'No results found' : 'No emails sent yet'}
                        </p>
                        <p className="text-sm text-muted-foreground max-w-sm">
                          {searchQuery ? 'Try a different search.' : 'Use the API to send emails — they\'ll appear here in real-time.'}
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Sidebar */}
          <div className="hidden xl:flex flex-col w-[320px] shrink-0 sticky top-14 self-start h-[calc(100vh-3.5rem)] overflow-y-auto border-l border-border bg-background/50 backdrop-blur-sm">
            <div className="p-4 space-y-4">
              <Card className="rounded-lg border border-border bg-card/50 shadow-sm">
                <CardHeader className="px-4 py-3 border-b border-border space-y-0">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold text-foreground">API Credentials</CardTitle>
                    <span className="flex items-center gap-1 text-xs font-medium text-green-600 dark:text-green-400">
                      <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                      Active
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="p-4 space-y-3">
                  <CopyField label="API Key" value={userData?.apiKey} />
                </CardContent>
              </Card>

              <Card className="rounded-lg border border-border bg-card/50 shadow-sm">
                <CardHeader className="px-4 py-3 border-b border-border space-y-0">
                  <CardTitle className="text-sm font-semibold text-foreground">Account</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {[
                    { icon: Mail, label: 'Email', value: userData?.email },
                    { icon: CalendarDays, label: 'Member since', value: fmtDate(userData?.createdAt), sub: memberDays !== null ? `${memberDays} days ago` : null },
                    { icon: Key, label: 'Role', value: 'Developer' },
                  ].map(({ icon: Icon, label, value, sub }) => (
                    <div key={label} className="flex items-start gap-3 px-4 py-3 border-b border-border last:border-0">
                      <div className="p-2 rounded-md bg-muted/50 border border-border mt-0.5 shrink-0">
                        <Icon size={12} className="text-muted-foreground" strokeWidth={2} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] text-muted-foreground mb-0.5 font-medium uppercase tracking-wider">{label}</p>
                        <p className="text-sm font-medium text-foreground truncate">{value || '—'}</p>
                        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {topDomains.length > 0 && (
                <Card className="rounded-lg border border-border bg-card/50 shadow-sm">
                  <CardHeader className="px-4 py-3 border-b border-border space-y-0">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-semibold text-foreground">Top Recipient Domains</CardTitle>
                      <span className="text-xs text-muted-foreground">{Object.keys(domainMap).length} total</span>
                    </div>
                  </CardHeader>
                  <CardContent className="px-4 py-3">
                    {topDomains.map(([domain, count]) => (
                      <DomainRow key={domain} domain={domain} count={count} max={maxDomain} />
                    ))}
                  </CardContent>
                </Card>
              )}

              <Card className="rounded-lg border border-border bg-card/50 shadow-sm">
                <CardHeader className="px-4 py-3 border-b border-border space-y-0">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold text-foreground">Audience Groups</CardTitle>
                    <span className="text-xs font-semibold text-foreground rounded-md border border-border bg-muted/50 px-2 py-0.5">
                      {loadingAudiences ? '…' : audiences.length}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {loadingAudiences ? (
                    <div className="flex justify-center py-8">
                      <Loader2 size={16} className="text-muted-foreground animate-spin" strokeWidth={2} />
                    </div>
                  ) : audiences.length > 0 ? (
                    <div className="divide-y divide-border">
                      {audiences.map(group => (
                        <div key={group.id} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors cursor-pointer group">
                          <div className="w-9 h-9 rounded-md bg-muted/50 border border-border flex items-center justify-center shrink-0 overflow-hidden">
                            {group.iconType === 'emoji' ? (
                              <span className="text-base">{group.icon}</span>
                            ) : group.iconType === 'url' ? (
                              <img src={group.icon} className="w-full h-full object-cover" alt="" />
                            ) : (
                              <Users size={14} className="text-muted-foreground" strokeWidth={2} />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{group.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {group.contacts?.length ?? 0} contact{(group.contacts?.length ?? 0) !== 1 ? 's' : ''}
                            </p>
                          </div>
                          <ChevronRight size={14} className="text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" strokeWidth={2} />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-8 gap-2 text-center px-4">
                      <div className="w-10 h-10 rounded-md bg-muted/50 border border-border flex items-center justify-center">
                        <Users size={18} className="text-muted-foreground" strokeWidth={2} />
                      </div>
                      <p className="text-sm text-muted-foreground">No audience groups yet</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
