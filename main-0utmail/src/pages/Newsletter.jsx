import React, { useEffect, useMemo, useState } from 'react';
import { ref, onValue, push, set } from 'firebase/database';
import {
  Menu, Plus, Copy, Users, Sparkles, Send,
  Globe, LineChart, Layers, Check, Search,
  CircleDot, CalendarDays, ChevronRight, ArrowUpRight, Loader2
} from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Link } from 'react-router-dom';

const APP_ORIGIN = typeof window !== 'undefined' ? window.location.origin : 'https://app.0utmail.com';

const BANNERS = [
  'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?q=80&w=2072&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?q=80&w=2072&auto=format&fit=crop',
];

// ─── Visual Elements ─────────────────────────────────────────────────────────

const DotPattern = () => (
  <div
    className="pointer-events-none absolute inset-0 z-0 opacity-[0.4]"
    style={{
      backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.15) 1px, transparent 0)`,
      backgroundSize: '24px 24px',
    }}
  />
);

const CopyField = ({ label, value, mono = true }) => {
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
        <span className={`flex-1 text-xs text-foreground truncate ${mono ? 'font-mono' : 'font-sans'}`}>
          {value || '—'}
        </span>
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

const KpiCard = ({ icon: Icon, iconColor, bg, label, value, sub }) => (
  <Card className="border-border bg-card/50 backdrop-blur-sm rounded-xl border shadow-sm hover:shadow-md transition-shadow">
    <CardContent className="p-4 sm:p-5">
      <div className={`w-9 h-9 rounded-md ${bg} flex items-center justify-center mb-3 border border-border/50`}>
        <Icon size={16} className={iconColor} strokeWidth={2} />
      </div>
      <p className="text-xl sm:text-2xl font-semibold text-foreground tracking-tight leading-none mb-1">{value ?? '—'}</p>
      <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{label}</p>
      {sub && <p className="text-[10px] text-muted-foreground/80 mt-1">{sub}</p>}
    </CardContent>
  </Card>
);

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

// ─── Helpers ─────────────────────────────────────────────────────────────────

const slugify = (text) =>
  text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')       // Replace spaces with -
    .replace(/[^\w-]+/g, '')    // Remove all non-word chars
    .replace(/--+/g, '-');      // Replace multiple - with single -

const fmt = (isoString) => {
  if (!isoString) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  }).format(new Date(isoString));
};

const fmtDate = (isoString) => {
  if (!isoString) return 'Not yet';
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(isoString));
};

// ─── Component ───────────────────────────────────────────────────────────────

export default function Newsletter({ onMenuClick }) {
  const { userData } = useAuth();
  const apiKey = userData?.apiKey;

  const [newsletters, setNewsletters] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [subscribers, setSubscribers] = useState([]);
  const [sendLogs, setSendLogs] = useState([]);
  const [workspaceSendLogs, setWorkspaceSendLogs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Create Newsletter Form States
  const [createForm, setCreateForm] = useState({
    title: '',
    slug: '',
    tagline: '',
    heroImage: '',
    accentColor: '#10b981'
  });
  const [creating, setCreating] = useState(false);

  const [activeBanner, setActiveBanner] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setActiveBanner((prev) => (prev + 1) % BANNERS.length), 6000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!apiKey) return;
    const listRef = ref(db, `newsletters/${apiKey}`);
    return onValue(listRef, (snapshot) => {
      const data = snapshot.val();
      if (!data) {
        setNewsletters([]);
        setSelectedId(null);
        return;
      }
      const entries = Object.entries(data)
        .map(([id, value]) => ({ id, ...value }))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setNewsletters(entries);
      if (!selectedId && entries.length > 0) setSelectedId(entries[0].id);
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
        .sort((a, b) => new Date(b.subscribedAt || 0) - new Date(a.subscribedAt || 0))
        .reverse();
      setSubscribers(entries);
    });
  }, [apiKey, selectedId]);

  useEffect(() => {
    if (!apiKey || !selectedId) {
      setSendLogs([]);
      return;
    }
    const logRef = ref(db, `newsletterSends/${apiKey}/${selectedId}`);
    return onValue(logRef, (snapshot) => {
      const data = snapshot.val();
      if (!data) {
        setSendLogs([]);
        return;
      }
      const entries = Object.entries(data)
        .map(([id, value]) => ({ id, ...value }))
        .sort((a, b) => new Date(b.sentAt || 0) - new Date(a.sentAt || 0));
      setSendLogs(entries);
    });
  }, [apiKey, selectedId]);

  useEffect(() => {
    if (!apiKey) {
      setWorkspaceSendLogs([]);
      return;
    }
    const workspaceLogRef = ref(db, `newsletterSends/${apiKey}`);
    return onValue(workspaceLogRef, (snapshot) => {
      const data = snapshot.val();
      if (!data) {
        setWorkspaceSendLogs([]);
        return;
      }
      const flattened = Object.entries(data).flatMap(([newsletterId, sends]) =>
        Object.entries(sends || {}).map(([id, value]) => ({ id, newsletterId, ...value }))
      );
      flattened.sort((a, b) => new Date(b.sentAt || 0) - new Date(a.sentAt || 0));
      setWorkspaceSendLogs(flattened);
    });
  }, [apiKey]);

  const selectedNewsletter = useMemo(
    () => newsletters.find((n) => n.id === selectedId) || null,
    [newsletters, selectedId]
  );

  const workspaceStats = useMemo(() => {
    const totalSubs = newsletters.reduce((acc, item) => acc + (item.subscriberCount || 0), 0);
    const totalSends = newsletters.reduce((acc, item) => acc + (item.sendCount || 0), 0);
    const lastCampaignDate = newsletters
      .map((item) => item.lastSentAt)
      .filter(Boolean)
      .sort((a, b) => new Date(b) - new Date(a))[0];
    return {
      totalSubs,
      totalNewsletters: newsletters.length,
      totalSends,
      lastCampaign: lastCampaignDate ? new Date(lastCampaignDate).toLocaleDateString() : 'Not yet',
    };
  }, [newsletters]);

  const totalSubscribers = subscribers.length;

  const recentWorkspaceLogs = useMemo(() => {
    let filtered = workspaceSendLogs.map((log) => ({
      ...log,
      newsletterTitle: newsletters.find((item) => item.id === log.newsletterId)?.title || 'Newsletter',
    }));
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(l =>
        (l.subject || '').toLowerCase().includes(q) ||
        (l.newsletterTitle || '').toLowerCase().includes(q)
      );
    }
    return filtered;
  }, [workspaceSendLogs, newsletters, searchQuery]);

  const shareUrl = selectedNewsletter
    ? `${APP_ORIGIN.replace(/\/$/, '')}/n/${selectedNewsletter.slug}`
    : '';

  // Handle Form Actions
  const handleGenerateSlug = (titleVal) => {
    setCreateForm((prev) => ({
      ...prev,
      title: titleVal,
      slug: slugify(titleVal)
    }));
  };

  const handleCreateNewsletter = async () => {
    if (!createForm.title || !createForm.slug || !apiKey) return;
    setCreating(true);
    try {
      const newListRef = push(ref(db, `newsletters/${apiKey}`));
      await set(newListRef, {
        title: createForm.title,
        slug: createForm.slug,
        tagline: createForm.tagline,
        heroImage: createForm.heroImage,
        accentColor: createForm.accentColor,
        createdAt: new Date().toISOString(),
        subscriberCount: 0,
        sendCount: 0,
      });
      setCreateForm({
        title: '',
        slug: '',
        tagline: '',
        heroImage: '',
        accentColor: '#10b981'
      });
      setSelectedId(newListRef.key);
    } catch (error) {
      console.error('Error creating newsletter:', error);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="relative flex flex-col min-w-0 flex-1 min-h-screen bg-background">
      <DotPattern />

      {/* Header */}
      <header className="sticky top-0 z-30 flex h-14 min-h-[52px] items-center justify-between border-b border-border bg-background/80 backdrop-blur-md px-4 md:px-6 shrink-0 pt-[env(safe-area-inset-top)]">
        <div className="flex items-center gap-2">
          <button
            onClick={onMenuClick}
            aria-label="Open menu"
            className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center -ml-1 text-muted-foreground hover:text-foreground transition-colors rounded-md hover:bg-accent touch-manipulation"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="hidden md:flex items-center gap-1.5 rounded-md border border-border bg-card/50 px-2.5 py-1">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <span className="text-[10px] font-medium text-green-600 dark:text-green-400 uppercase tracking-wider">Command</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!!newsletters.length && (
            <Button variant="outline" className="gap-2" size="sm" onClick={() => setSelectedId(newsletters[0]?.id)}>
              <Layers size={14} /> Latest
            </Button>
          )}
          <Button className="gap-2" size="sm" asChild>
            <Link to="/newsletter/new">
              <Plus size={14} /> New send
            </Link>
          </Button>
        </div>
      </header>

      <div className="flex flex-col xl:flex-row flex-1 min-h-0 relative z-10">

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto min-w-0">
          <div className="px-4 md:px-6 py-6 space-y-6 max-w-5xl xl:max-w-6xl mx-auto">

            {/* Banner */}
            <div className="relative w-full h-36 sm:h-44 md:h-52 rounded-2xl overflow-hidden border border-border shadow-sm">
              {BANNERS.map((src, index) => (
                <img
                  key={src}
                  src={src}
                  alt=""
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
                    activeBanner === index ? 'opacity-40' : 'opacity-0'
                  }`}
                />
              ))}
              <div className="absolute inset-0 bg-background/85" />
              <div
                className="absolute inset-0 opacity-30"
                style={{
                  backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.3) 1px, transparent 0)`,
                  backgroundSize: '20px 20px',
                }}
              />
              <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-6">
                <div className="flex items-center gap-2 mb-1.5 sm:mb-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card/80 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] font-medium text-muted-foreground uppercase tracking-wider truncate shadow-sm">
                    <CircleDot size={10} className="text-green-500 shrink-0" strokeWidth={2} />
                    {userData?.owner ? `${userData.owner}'s workspace` : 'Workspace'}
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl md:text-3xl font-semibold text-foreground tracking-tight">Newsletter Command Room</h1>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-xl line-clamp-2 sm:line-clamp-none">
                  Spin up signup pages, monitor subscriber health, and launch sends without leaving this dashboard.
                </p>
              </div>
              <div className="absolute bottom-4 right-4 flex gap-1.5">
                {BANNERS.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveBanner(i)}
                    className={`h-1.5 rounded-sm transition-all duration-300 ${
                      activeBanner === i ? 'bg-foreground w-4' : 'bg-muted-foreground/40 w-1.5 hover:bg-muted-foreground/60'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
              <KpiCard
                icon={Users} bg="bg-emerald-500/10" iconColor="text-emerald-600 dark:text-emerald-400"
                label="Total subscribers" value={workspaceStats.totalSubs.toLocaleString()}
                sub={`${workspaceStats.totalNewsletters} active lists`}
              />
              <KpiCard
                icon={LineChart} bg="bg-blue-500/10" iconColor="text-blue-600 dark:text-blue-400"
                label="Campaigns sent" value={(workspaceStats.totalSends || 0).toLocaleString()}
                sub={`Last: ${workspaceStats.lastCampaign}`}
              />
              <KpiCard
                icon={Globe} bg="bg-violet-500/10" iconColor="text-violet-600 dark:text-violet-400"
                label="Signup pages" value={workspaceStats.totalNewsletters.toLocaleString()}
                sub="With unique slugs"
              />
              <KpiCard
                icon={Send} bg="bg-amber-500/10" iconColor="text-amber-600 dark:text-amber-400"
                label="Recent reach" value={workspaceSendLogs[0]?.sentCount?.toLocaleString() || '—'}
                sub={workspaceSendLogs[0] ? fmt(workspaceSendLogs[0].sentAt) : 'No sends yet'}
              />
            </div>

            {/* Actions & Workspaces View */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">

              {/* Prominent Launch Newsletter Send Card */}
              <Card className="lg:col-span-1 rounded-xl border border-green-500/20 bg-gradient-to-b from-green-500/10 to-transparent shadow-sm flex flex-col justify-center items-center text-center p-6 relative overflow-hidden group">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(16,185,129,0.1),transparent_70%)] pointer-events-none" />
                <div className="relative z-10 flex flex-col items-center w-full mt-2">
                  <div className="w-16 h-16 rounded-2xl bg-green-500/20 border border-green-500/30 flex items-center justify-center mb-5 text-green-600 dark:text-green-400 shadow-inner group-hover:scale-110 transition-transform duration-500">
                    <Send size={28} className="ml-1" strokeWidth={2} />
                  </div>
                  <h3 className="text-xl font-bold text-foreground tracking-tight mb-2">Launch Newsletter</h3>
                  <p className="text-sm text-muted-foreground mb-8 max-w-[220px]">
                    Draft and send a new campaign to your audience instantly.
                  </p>
                  <Button className="w-full gap-2 h-12 text-base font-semibold bg-green-600 hover:bg-green-700 text-white shadow-lg shadow-green-500/20 transition-all hover:shadow-xl hover:-translate-y-0.5" asChild>
                    <Link to="/newsletter/new">
                      <Sparkles size={18} /> Launch Send
                    </Link>
                  </Button>
                </div>
              </Card>

              {/* Workspace Newsletters List */}
              <Card className="lg:col-span-2 rounded-xl border border-border bg-card/50 backdrop-blur-sm shadow-sm flex flex-col max-h-[460px]">
                <CardHeader className="px-5 py-4 border-b border-border flex items-center justify-between shrink-0 flex-row">
                  <div>
                    <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
                      <Layers size={18} />
                      Workspace Newsletters
                    </CardTitle>
                  </div>
                  <span className="text-xs font-semibold text-foreground rounded-md border border-border bg-muted/50 px-2 py-0.5">
                    {newsletters.length} total
                  </span>
                </CardHeader>
                <CardContent className="p-0 overflow-y-auto">
                  {newsletters.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 gap-3 text-center px-4 h-full min-h-[250px]">
                      <div className="w-12 h-12 rounded-xl bg-muted/50 border border-border flex items-center justify-center">
                        <Sparkles size={20} className="text-muted-foreground" strokeWidth={2} />
                      </div>
                      <p className="text-sm text-muted-foreground">No newsletters created yet</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-border">
                      {newsletters.map((item) => {
                        const isActive = item.id === selectedId;
                        return (
                          <div
                            key={item.id}
                            onClick={() => setSelectedId(item.id)}
                            className={`flex items-center gap-4 px-5 py-3.5 cursor-pointer transition-colors group ${
                              isActive ? 'bg-muted/50 border-l-2 border-l-foreground' : 'hover:bg-muted/30 border-l-2 border-l-transparent'
                            }`}
                          >
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                                isActive ? 'bg-background border-border shadow-sm' : 'bg-muted/50 border-transparent'
                              }`}
                            >
                              <Globe size={16} className={isActive ? 'text-foreground' : 'text-muted-foreground'} strokeWidth={2} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={`text-[15px] font-medium truncate ${isActive ? 'text-foreground' : 'text-foreground/80'}`}>
                                {item.title}
                              </p>
                              <p className="text-xs text-muted-foreground truncate mt-0.5">
                                {(item.subscriberCount || 0).toLocaleString()} subs <span className="mx-1.5 opacity-50">•</span> /n/{item.slug}
                              </p>
                            </div>
                            <Link to={`/newsletter/${item.id}`} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all touch-manipulation">
                              <ArrowUpRight size={18} strokeWidth={2} />
                            </Link>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Form to Create New (Preserved Code in comments) */}
              {/* <Card className="rounded-lg border border-border bg-card/50 backdrop-blur-sm shadow-sm" id="newsletter-create"> ... </Card> */}

            </div>

            {/* Send Records Log View */}
            <Card className="rounded-xl border border-border bg-card/50 backdrop-blur-sm shadow-sm overflow-hidden">
              <CardHeader className="px-5 py-5 border-b border-border flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0 gap-4">
                <div className="min-w-0">
                  <CardTitle className="text-base font-semibold text-foreground">Campaign History Log</CardTitle>
                  <CardDescription className="text-sm mt-1">
                    {workspaceSendLogs.length} total sends across your workspace
                  </CardDescription>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="relative flex items-center w-full sm:w-auto">
                    <Search className="absolute left-3 w-4 h-4 text-muted-foreground" strokeWidth={2} />
                    <input
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      type="text"
                      placeholder="Search campaigns…"
                      className="h-10 pl-9 pr-3 w-full sm:w-64 rounded-md border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring focus:border-ring transition-colors shadow-sm touch-manipulation"
                    />
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-0">
                {recentWorkspaceLogs.length > 0 ? (
                  <div className="overflow-x-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
                    <table className="w-full min-w-[600px] text-left">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          <th className="h-11 px-5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Campaign</th>
                          <th className="h-11 px-5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                          <th className="h-11 px-5 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">Recipients</th>
                          <th className="h-11 px-5 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Date Sent</th>
                          <th className="h-11 w-12 px-2" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {recentWorkspaceLogs.map((log) => (
                          <tr key={log.id} className="group hover:bg-muted/30 transition-colors cursor-pointer">
                            <td className="px-5 py-3.5">
                              <div className="flex items-center gap-3.5">
                                <div className="w-9 h-9 rounded-lg bg-muted/80 border border-border flex items-center justify-center shrink-0 shadow-sm">
                                  <span className="text-xs font-bold text-muted-foreground uppercase">
                                    {(log.subject || '?').charAt(0)}
                                  </span>
                                </div>
                                <div className="flex flex-col min-w-0">
                                  <span className="text-sm font-medium text-foreground truncate max-w-[250px]">{log.subject || 'Untitled campaign'}</span>
                                  <span className="text-[11px] text-muted-foreground uppercase tracking-wider truncate mt-0.5">{log.newsletterTitle}</span>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-3.5">
                              <Badge status="delivered" />
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <span className="text-sm font-semibold text-foreground tabular-nums">{log.sentCount || 0}</span>
                            </td>
                            <td className="px-5 py-3.5 text-right hidden sm:table-cell">
                              <span className="text-xs text-muted-foreground tabular-nums">{fmt(log.sentAt)}</span>
                            </td>
                            <td className="px-3 py-3.5 text-right">
                              <Link to={`/newsletter/${log.newsletterId}`} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all touch-manipulation">
                                <ArrowUpRight size={18} strokeWidth={2} />
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="px-5 py-3.5 border-t border-border bg-muted/20">
                      <span className="text-xs text-muted-foreground font-medium">
                        {searchQuery ? `${recentWorkspaceLogs.length} found` : `${workspaceSendLogs.length} records total`}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-16 gap-4 text-center px-6">
                    <div className="w-14 h-14 rounded-2xl bg-muted/50 border border-border flex items-center justify-center shadow-sm">
                      <Send size={24} className="text-muted-foreground" strokeWidth={2} />
                    </div>
                    <div>
                      <p className="text-base font-semibold text-foreground mb-1">
                        {searchQuery ? 'No results found' : 'No campaigns sent yet'}
                      </p>
                      <p className="text-sm text-muted-foreground max-w-sm">
                        {searchQuery ? 'Try a different search query.' : 'Send a newsletter update, and it will be logged here.'}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

          </div>
        </div>

        {/* Right Sidebar Stack */}
        <div className="flex flex-col w-full xl:w-[320px] shrink-0 xl:sticky xl:top-14 xl:self-start h-auto xl:h-[calc(100vh-3.5rem)] overflow-y-auto border-t xl:border-t-0 xl:border-l border-border bg-background/50 backdrop-blur-sm">
          <div className="p-5 space-y-5">

            <Card className="rounded-xl border border-border bg-card/50 shadow-sm">
              <CardHeader className="px-5 py-4 border-b border-border space-y-0">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold text-foreground">Selected Details</CardTitle>
                  <span className="flex items-center gap-1.5 text-xs font-medium text-green-600 dark:text-green-400 bg-green-500/10 px-2 py-0.5 rounded-md border border-green-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" /> Live
                  </span>
                </div>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                {!selectedNewsletter ? (
                  <p className="text-xs text-muted-foreground text-center py-2">No newsletter selected.</p>
                ) : (
                  <>
                    <CopyField label="Public Share URL" value={shareUrl} mono={true} />
                    <div className="pt-4 border-t border-border mt-2 space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Created</span>
                        <span className="text-xs font-medium text-foreground">{fmtDate(selectedNewsletter.createdAt)}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Last Sent</span>
                        <span className="text-xs font-medium text-foreground">{fmtDate(selectedNewsletter.lastSentAt)}</span>
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <Card className="rounded-xl border border-border bg-card/50 shadow-sm">
              <CardHeader className="px-5 py-4 border-b border-border space-y-0">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold text-foreground">Subscriber Roster</CardTitle>
                  <span className="text-xs font-semibold text-foreground rounded-md border border-border bg-muted/50 px-2 py-0.5 shadow-sm">
                    {totalSubscribers}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {!selectedNewsletter ? (
                  <div className="py-8 text-xs text-muted-foreground text-center">Select list to view</div>
                ) : subscribers.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 gap-3 text-center px-4">
                    <div className="w-10 h-10 rounded-lg bg-muted/50 border border-border flex items-center justify-center">
                      <Users size={16} className="text-muted-foreground" strokeWidth={2} />
                    </div>
                    <p className="text-xs text-muted-foreground">List is empty</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border max-h-[280px] overflow-y-auto">
                    {subscribers.map((sub) => (
                      <div key={sub.id} className="flex items-center gap-3.5 px-5 py-3 hover:bg-muted/30 transition-colors group">
                        <div className="w-9 h-9 rounded-lg bg-muted/50 border border-border flex items-center justify-center shrink-0 shadow-sm">
                          <span className="text-[13px] font-bold text-muted-foreground uppercase">
                            {(sub.email || '?').charAt(0)}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{sub.email}</p>
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider truncate mt-0.5">
                            Joined {fmtDate(sub.subscribedAt)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="rounded-xl border border-border bg-card/50 shadow-sm">
              <CardHeader className="px-5 py-4 border-b border-border space-y-0">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold text-foreground">List History</CardTitle>
                  <span className="text-xs font-semibold text-foreground rounded-md border border-border bg-muted/50 px-2 py-0.5 shadow-sm">
                    {sendLogs.length}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {!selectedNewsletter ? (
                  <div className="py-8 text-xs text-muted-foreground text-center">Select list to view</div>
                ) : sendLogs.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 gap-3 text-center px-4">
                    <div className="w-10 h-10 rounded-lg bg-muted/50 border border-border flex items-center justify-center">
                      <CalendarDays size={16} className="text-muted-foreground" strokeWidth={2} />
                    </div>
                    <p className="text-xs text-muted-foreground">No history</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border max-h-[280px] overflow-y-auto">
                    {sendLogs.map((log) => (
                      <div key={log.id} className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/30 transition-colors">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{log.subject}</p>
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider truncate mt-0.5">
                            {fmt(log.sentAt)}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-foreground tabular-nums shrink-0 bg-muted/50 px-2 py-1 rounded-md border border-border shadow-sm">
                          {log.sentCount}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

          </div>
        </div>

      </div>
    </div>
  );
}
