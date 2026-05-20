import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { ref, onValue, get, set } from 'firebase/database';
import { ADMIN_EMAILS, isAdminEmail } from '../lib/admin';
import {
  ShieldCheck,
  ShieldAlert,
  Users,
  Zap,
  Mail,
  Database,
  Search,
  RefreshCw,
  Eye,
  Plus,
  Ban,
  Loader2,
  X,
  Info,
  ClipboardCopy,
  Crown,
  Activity,
  Layers
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';

const DotPattern = () => (
  <div
    className="pointer-events-none absolute inset-0 z-0 opacity-[0.35]"
    style={{
      backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.18) 1px, transparent 0)`,
      backgroundSize: '22px 22px',
    }}
  />
);

const formatDate = (value) => {
  if (!value) return '—';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
    }).format(new Date(value));
  } catch {
    return value;
  }
};

const numberWithSeparator = (value = 0) =>
  Number(value).toLocaleString(undefined, { maximumFractionDigits: 0 });

export default function Admin({ onMenuClick }) {
  const { currentUser } = useAuth();
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [detailWorkspace, setDetailWorkspace] = useState(null);
  const [creditModal, setCreditModal] = useState(null);
  const [creditAmount, setCreditAmount] = useState('');
  const [creditError, setCreditError] = useState('');
  const [savingCredit, setSavingCredit] = useState(false);
  const [pendingZero, setPendingZero] = useState('');
  const [lastRefresh, setLastRefresh] = useState(null);

  const isAllowed = isAdminEmail(currentUser?.email || '');

  const buildWorkspacePayload = useCallback(async (uid, entry) => {
    const apiKey = entry?.apiKey;
    if (!apiKey) return null;

    const [profileSnap, emailsSnap, audiencesSnap] = await Promise.all([
      get(ref(db, `${apiKey}`)),
      get(ref(db, `${apiKey}/emails`)),
      get(ref(db, `audiences/${apiKey}`))
    ]);

    const profile = profileSnap.exists() ? profileSnap.val() : {};
    const emailsData = emailsSnap.exists() ? emailsSnap.val() : null;
    const audiencesData = audiencesSnap.exists() ? audiencesSnap.val() : null;

    let emailsSent = 0;
    let lastEmailAt = null;
    if (emailsData) {
      const entries = Object.values(emailsData);
      emailsSent = entries.length;
      entries.forEach((item) => {
        if (item?.addedAt) {
          const ts = new Date(item.addedAt).getTime();
          if (!Number.isNaN(ts)) {
            if (!lastEmailAt || ts > lastEmailAt) lastEmailAt = ts;
          }
        }
      });
    }

    return {
      uid,
      apiKey,
      owner: profile.owner || profile.name || 'Unknown',
      email: profile.email || entry.email || '—',
      credit: typeof profile.credit === 'number' ? profile.credit : 0,
      createdAt: profile.createdAt || null,
      photoURL: profile.photoURL,
      lastEmailAt: lastEmailAt ? new Date(lastEmailAt).toISOString() : null,
      emailsSent,
      audienceCount: audiencesData ? Object.keys(audiencesData).length : 0,
      rawProfile: profile,
    };
  }, []);

  const hydrateSnapshot = useCallback(async (snapshot) => {
    if (!snapshot.exists()) return [];
    const entries = Object.entries(snapshot.val());
    const dataset = await Promise.all(entries.map(([uid, entry]) => buildWorkspacePayload(uid, entry)));
    return dataset
      .filter(Boolean)
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }, [buildWorkspacePayload]);

  useEffect(() => {
    if (!isAllowed) return; // No subscription if not allowed
    let active = true;
    const usersRef = ref(db, 'users');
    setLoading(true);

    const unsubscribe = onValue(usersRef, async (snapshot) => {
      setRefreshing(true);
      try {
        const dataset = await hydrateSnapshot(snapshot);
        if (!active) return;
        setWorkspaces(dataset);
        setLastRefresh(new Date());
        setError('');
      } catch (err) {
        console.error('Admin load failed:', err);
        if (active) setError('Failed to load admin data. Try refreshing.');
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [hydrateSnapshot, isAllowed]);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      const snapshot = await get(ref(db, 'users'));
      const dataset = await hydrateSnapshot(snapshot);
      setWorkspaces(dataset);
      setLastRefresh(new Date());
      setError('');
    } catch (err) {
      console.error('Manual refresh failed:', err);
      setError('Manual refresh failed. Please try again.');
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  };

  const filteredWorkspaces = useMemo(() => {
    if (!search.trim()) return workspaces;
    const term = search.toLowerCase();
    return workspaces.filter((w) => (
      w.owner?.toLowerCase().includes(term) ||
      w.email?.toLowerCase().includes(term) ||
      w.apiKey?.toLowerCase().includes(term)
    ));
  }, [search, workspaces]);

  const stats = useMemo(() => {
    const totalCredits = workspaces.reduce((sum, w) => sum + (w.credit || 0), 0);
    const zeroCredits = workspaces.filter((w) => (w.credit || 0) === 0).length;
    const emailSum = workspaces.reduce((sum, w) => sum + (w.emailsSent || 0), 0);
    return {
      total: workspaces.length,
      totalCredits,
      zeroCredits,
      totalEmails: emailSum,
      avgCredits: workspaces.length ? Math.round(totalCredits / workspaces.length) : 0,
    };
  }, [workspaces]);

  const openCreditModal = (workspace) => {
    setCreditModal(workspace);
    setCreditAmount('');
    setCreditError('');
  };

  const closeCreditModal = () => {
    if (savingCredit) return;
    setCreditModal(null);
    setCreditAmount('');
    setCreditError('');
  };

  const handleCreditSubmit = async () => {
    if (!creditModal) return;
    const amount = parseInt(creditAmount, 10);
    if (Number.isNaN(amount) || amount <= 0) {
      setCreditError('Enter a positive credit amount.');
      return;
    }

    setSavingCredit(true);
    setCreditError('');
    try {
      const newCredit = (creditModal.credit || 0) + amount;
      await set(ref(db, `${creditModal.apiKey}/credit`), newCredit);
      closeCreditModal();
    } catch (err) {
      console.error('Credit update failed:', err);
      setCreditError('Failed to update credits.');
    } finally {
      setSavingCredit(false);
    }
  };

  const handleRemoveAllCredits = async (workspace) => {
    if (!window.confirm(`Remove all credits for ${workspace.owner}?`)) return;
    setPendingZero(workspace.apiKey);
    try {
      await set(ref(db, `${workspace.apiKey}/credit`), 0);
    } catch (err) {
      console.error('Remove credits failed:', err);
      setError('Failed to remove credits.');
    } finally {
      setPendingZero('');
    }
  };

  if (!isAllowed) {
    return (
      <div className="relative flex flex-col min-h-screen bg-background text-foreground">
        <DotPattern />
        <header className="flex h-14 items-center border-b border-border px-4 md:px-6 bg-background/80 backdrop-blur-md z-10">
          <ShieldAlert className="mr-3" size={18} strokeWidth={2} />
          <h1 className="text-sm font-semibold tracking-wide uppercase">Admin Access Required</h1>
        </header>
        <main className="flex-1 flex items-center justify-center px-4">
          <div className="max-w-md text-center space-y-4">
            <ShieldCheck className="mx-auto text-muted-foreground" size={32} strokeWidth={2} />
            <p className="text-lg font-semibold">This area is restricted.</p>
            <p className="text-sm text-muted-foreground">
              You must sign in with one of the authorized admin accounts to manage workspaces.
            </p>
            <div className="text-xs text-muted-foreground border border-dashed border-border rounded-lg p-3">
              <p className="font-semibold mb-1 uppercase tracking-wider text-[10px] text-foreground">Allowed Emails</p>
              <ul className="space-y-1">
                {ADMIN_EMAILS.map((email) => (
                  <li key={email}>{email}</li>
                ))}
              </ul>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col min-h-screen bg-background text-foreground">
      <DotPattern />

      <header className="sticky top-0 z-30 flex h-14 min-h-[52px] items-center justify-between border-b border-border bg-background/80 backdrop-blur-md px-4 md:px-6">
        <div className="flex items-center gap-2 md:gap-3">
          <button
            onClick={onMenuClick}
            aria-label="Open menu"
            className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center -ml-1 text-muted-foreground hover:text-foreground rounded-md hover:bg-accent"
          >
            <Layers className="w-5 h-5" />
          </button>
          <div className="hidden md:flex items-center gap-2 rounded-md border border-border bg-card/50 px-2.5 py-1">
            <ShieldCheck size={14} className="text-muted-foreground" strokeWidth={2} />
            <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Admin Panel</span>
          </div>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
          {lastRefresh && <span>Last update: {formatDate(lastRefresh)}</span>}
          <button
            onClick={handleManualRefresh}
            className="inline-flex items-center gap-1 text-xs font-medium rounded-md border border-border px-3 py-1.5 hover:bg-accent transition-colors"
            disabled={refreshing}
          >
            {refreshing ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <RefreshCw className="w-3 h-3" />
            )}
            Refresh
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 overflow-y-auto px-4 md:px-6 py-6 space-y-6">
        {error && (
          <div className="rounded-md border border-red-500/30 bg-red-500/10 text-red-500 text-sm px-4 py-2 flex items-center gap-2">
            <Info size={14} />
            {error}
          </div>
        )}

        <Card className="border-border bg-card/60 backdrop-blur-md">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Crown size={16} className="text-amber-400" />
              Workspace Overview
            </CardTitle>
            <CardDescription>Realtime stats across all tenant workspaces.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="rounded-lg border border-border bg-background/60 p-4">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Users size={14} />
                  Workspaces
                </div>
                <p className="text-2xl font-semibold mt-1">{numberWithSeparator(stats.total)}</p>
              </div>
              <div className="rounded-lg border border-border bg-background/60 p-4">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Zap size={14} className="text-amber-400" />
                  Total Credits
                </div>
                <p className="text-2xl font-semibold mt-1">{numberWithSeparator(stats.totalCredits)}</p>
                <p className="text-[11px] text-muted-foreground">Avg: {numberWithSeparator(stats.avgCredits)}</p>
              </div>
              <div className="rounded-lg border border-border bg-background/60 p-4">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Mail size={14} className="text-blue-400" />
                  Emails Sent
                </div>
                <p className="text-2xl font-semibold mt-1">{numberWithSeparator(stats.totalEmails)}</p>
              </div>
              <div className="rounded-lg border border-border bg-background/60 p-4">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Database size={14} className="text-red-400" />
                  Zero Credit
                </div>
                <p className="text-2xl font-semibold mt-1">{numberWithSeparator(stats.zeroCredits)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card/60 backdrop-blur-md">
          <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="text-base font-semibold">Workspace Registry</CardTitle>
              <CardDescription>{filteredWorkspaces.length} of {workspaces.length} shown</CardDescription>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
              <div className="relative flex-1 md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search owner, email, API key"
                  className="w-full h-10 rounded-md border border-border bg-background pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-48 gap-3">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Loading workspaces…</span>
              </div>
            ) : filteredWorkspaces.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 gap-2 text-center px-6">
                <Activity className="w-5 h-5 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">No workspaces match the filters.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[800px] text-left">
                  <thead>
                    <tr className="border-b border-border bg-muted/30 text-xs uppercase tracking-wider text-muted-foreground">
                      <th className="py-3 px-4">Owner</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">API Key</th>
                      <th className="py-3 px-4">Credits</th>
                      <th className="py-3 px-4">Emails Sent</th>
                      <th className="py-3 px-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredWorkspaces.map((workspace) => (
                      <tr key={workspace.apiKey} className="hover:bg-muted/20">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-md bg-muted/60 border border-border flex items-center justify-center text-sm font-semibold">
                              {(workspace.owner || '?').charAt(0)}
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-foreground">{workspace.owner}</p>
                              <p className="text-[11px] text-muted-foreground">Joined {formatDate(workspace.createdAt)}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-sm font-mono">{workspace.email}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2 font-mono text-xs">
                            <span className="truncate max-w-[140px]">{workspace.apiKey}</span>
                            <button
                              className="text-muted-foreground hover:text-foreground"
                              onClick={() => navigator.clipboard.writeText(workspace.apiKey).catch(() => {})}
                              title="Copy API key"
                            >
                              <ClipboardCopy size={14} />
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-sm font-semibold">
                          {numberWithSeparator(workspace.credit || 0)}
                        </td>
                        <td className="py-3 px-4 text-sm">
                          {numberWithSeparator(workspace.emailsSent || 0)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap gap-2">
                            <Button variant="outline" size="sm" onClick={() => setDetailWorkspace(workspace)}>
                              <Eye size={14} />
                              View
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => openCreditModal(workspace)}>
                              <Plus size={14} />
                              Add Credits
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-red-500 border-red-500/40 hover:bg-red-500/10"
                              onClick={() => handleRemoveAllCredits(workspace)}
                              disabled={pendingZero === workspace.apiKey}
                            >
                              {pendingZero === workspace.apiKey ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <Ban size={14} />
                              )}
                              Remove
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {creditModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4">
          <div className="w-full max-w-md rounded-lg border border-border bg-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold">Add Credits</h3>
                <p className="text-sm text-muted-foreground">{creditModal.owner} ({creditModal.email})</p>
              </div>
              <button
                className="text-muted-foreground hover:text-foreground"
                onClick={closeCreditModal}
              >
                <X size={18} />
              </button>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Credit Amount</label>
              <input
                type="number"
                min="1"
                value={creditAmount}
                onChange={(e) => setCreditAmount(e.target.value)}
                placeholder="e.g. 500"
                className="w-full h-11 rounded-md border border-border bg-background px-3 text-sm"
              />
              {creditError && <p className="text-xs text-red-500">{creditError}</p>}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={closeCreditModal} disabled={savingCredit}>Cancel</Button>
              <Button onClick={handleCreditSubmit} disabled={savingCredit}>
                {savingCredit ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Add Credits'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {detailWorkspace && (
        <div className="fixed inset-0 z-40 flex items-center justify-end bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-lg h-full bg-card border-l border-border flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div>
                <h3 className="text-base font-semibold">Workspace Details</h3>
                <p className="text-sm text-muted-foreground">{detailWorkspace.owner}</p>
              </div>
              <button className="text-muted-foreground hover:text-foreground" onClick={() => setDetailWorkspace(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              <div className="rounded-lg border border-border p-4 bg-background/60">
                <p className="text-xs text-muted-foreground uppercase mb-1">Owner</p>
                <p className="text-sm font-semibold">{detailWorkspace.owner}</p>
                <p className="text-sm text-muted-foreground">{detailWorkspace.email}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-border p-3">
                  <p className="text-[11px] text-muted-foreground uppercase">Credits</p>
                  <p className="text-lg font-semibold">{numberWithSeparator(detailWorkspace.credit)}</p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-[11px] text-muted-foreground uppercase">Emails Sent</p>
                  <p className="text-lg font-semibold">{numberWithSeparator(detailWorkspace.emailsSent)}</p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-[11px] text-muted-foreground uppercase">Audience Groups</p>
                  <p className="text-lg font-semibold">{numberWithSeparator(detailWorkspace.audienceCount)}</p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-[11px] text-muted-foreground uppercase">Last Email</p>
                  <p className="text-sm font-semibold">{formatDate(detailWorkspace.lastEmailAt)}</p>
                </div>
              </div>
              <div className="rounded-lg border border-border p-4 bg-background/60">
                <p className="text-xs text-muted-foreground uppercase mb-2">API Key</p>
                <div className="flex items-center gap-2">
                  <code className="text-xs font-mono bg-muted/30 px-2 py-1 rounded">{detailWorkspace.apiKey}</code>
                  <button
                    className="text-muted-foreground hover:text-foreground"
                    onClick={() => navigator.clipboard.writeText(detailWorkspace.apiKey).catch(() => {})}
                  >
                    <ClipboardCopy size={14} />
                  </button>
                </div>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase mb-2">Raw Profile Data</p>
                <pre className="text-xs bg-background/60 border border-border rounded-lg p-3 overflow-auto max-h-64 whitespace-pre-wrap break-all">
{JSON.stringify(detailWorkspace.rawProfile, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
