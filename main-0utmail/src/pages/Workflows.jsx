import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { ref, onValue, remove } from 'firebase/database';
import {
  Menu, Plus, Search, MoreHorizontal,
  Workflow, Clock, PlayCircle, PauseCircle,
  Loader2, Bell, Settings, LogOut,
  Zap, GitBranch, Timer, Layers,
  MousePointerClick, Mail, ChevronRight, CircleDot,
  Trash2, Send, Key, FileCode, Users, FileSpreadsheet,
  Braces, UserPlus, UsersRound, Square
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';

// ─── Dot pattern background ──────────────────────────────────────────────────
const DotPattern = () => (
  <div
    className="pointer-events-none absolute inset-0 z-0 opacity-[0.4]"
    style={{
      backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.15) 1px, transparent 0)`,
      backgroundSize: '24px 24px',
    }}
  />
);

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (isoString) => {
  if (!isoString) return '—';
  const d = new Date(isoString);
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  const hrs = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  if (hrs < 24) return `${hrs}h ago`;
  if (days < 30) return `${days}d ago`;
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(d);
};

// Map node type → chip appearance
const NODE_META = {
  auth: { icon: Key, label: 'Auth', color: 'bg-red-500/10 text-red-400 border-red-500/20' },
  subject: { icon: Type, label: 'Subject', color: 'bg-purple-500/10 text-purple-400 border-purple-500/20' },
  body: { icon: Type, label: 'Body', color: 'bg-purple-500/10 text-purple-400 border-purple-500/20' },
  htmlBody: { icon: FileCode, label: 'HTML', color: 'bg-orange-500/10 text-orange-400 border-orange-500/20' },
  audienceManual: { icon: UserPlus, label: 'Manual', color: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' },
  audienceCsv: { icon: FileSpreadsheet, label: 'CSV', color: 'bg-green-500/10 text-green-400 border-green-500/20' },
  audienceGroup: { icon: UsersRound, label: 'Group', color: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20' },
  custom: { icon: Braces, label: 'JSON', color: 'bg-muted/80 text-muted-foreground border-border' },
  sendAction: { icon: Send, label: 'Send', color: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
  highlight: { icon: Square, label: 'Note', color: 'bg-muted/80 text-muted-foreground border-border' },
};
// We need Type — import it inline:
import { Type } from 'lucide-react';

// ─── Status badge ─────────────────────────────────────────────────────────────
const StatusBadge = ({ active }) => (
  <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium border ${active
      ? 'bg-green-500/10 text-green-400 border-green-500/20'
      : 'bg-muted/80 text-muted-foreground border-border'
    }`}>
    <span className={`w-1 h-1 rounded-full ${active ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground'}`} />
    {active ? 'Active' : 'Draft'}
  </span>
);

// ─── Node type chip ───────────────────────────────────────────────────────────
const NodeChip = ({ icon: Icon, label, color }) => (
  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-medium border ${color}`}>
    <Icon size={9} strokeWidth={2} />
    {label}
  </span>
);

// ─── KPI card ─────────────────────────────────────────────────────────────────
const KpiCard = ({ icon: Icon, bg, iconColor, label, value, loading }) => (
  <Card className="border-border bg-card/50 backdrop-blur-sm rounded-lg border shadow-sm hover:shadow-md transition-shadow">
    <CardContent className="p-4 sm:p-5">
      <div className={`w-9 h-9 rounded-md ${bg} flex items-center justify-center mb-3 border border-border/50`}>
        <Icon size={16} className={iconColor} strokeWidth={2} />
      </div>
      {loading ? (
        <div className="space-y-2 animate-pulse">
          <div className="h-6 w-12 bg-muted rounded" />
          <div className="h-3 w-24 bg-muted/50 rounded" />
        </div>
      ) : (
        <>
          <p className="text-xl sm:text-2xl font-semibold text-foreground tracking-tight leading-none mb-1">{value ?? '—'}</p>
          <p className="text-xs text-muted-foreground font-medium">{label}</p>
        </>
      )}
    </CardContent>
  </Card>
);

// ─── Workflow card ────────────────────────────────────────────────────────────
const WorkflowCard = ({ workflow, id, onClick, onDelete }) => {
  const [menuOpen, setMenuOpen] = useState(false);

  // Derive unique node types (exclude highlight/note) for chips
  const nodeTypes = [...new Set(
    (workflow.nodes || [])
      .map(n => n.type)
      .filter(t => t && t !== 'highlight')
  )].slice(0, 4);

  return (
    <div
      onClick={onClick}
      className="group relative flex flex-col justify-between p-4 sm:p-5 min-h-[180px] sm:h-52 rounded-lg border border-border bg-card/50 backdrop-blur-sm hover:border-muted-foreground/30 hover:bg-card/80 transition-all duration-200 cursor-pointer shadow-sm"
    >
      <div className="flex justify-between items-start">
        <div className="p-2 rounded-md border bg-indigo-500/10 border-indigo-500/20 shrink-0">
          <Workflow size={14} className="text-indigo-400" strokeWidth={2} />
        </div>

        {/* Context menu button */}
        <div className="relative">
          <button
            onClick={e => { e.stopPropagation(); setMenuOpen(o => !o); }}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-all opacity-100 sm:opacity-0 sm:group-hover:opacity-100 touch-manipulation"
          >
            <MoreHorizontal size={14} strokeWidth={2} />
          </button>
          {menuOpen && (
            <>
              {/* Click-away overlay */}
              <div className="fixed inset-0 z-10" onClick={e => { e.stopPropagation(); setMenuOpen(false); }} />
              <div className="absolute right-0 top-9 z-20 w-36 bg-card border border-border rounded-lg shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                <button
                  onClick={e => {
                    e.stopPropagation();
                    setMenuOpen(false);
                    onDelete();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  <Trash2 size={12} strokeWidth={2} />
                  Delete
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 pt-3">
        <h3 className="text-sm font-semibold text-foreground tracking-tight mb-1 line-clamp-1">{workflow.name}</h3>
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
          {workflow.description || 'No description provided.'}
        </p>
      </div>

      {nodeTypes.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-3">
          {nodeTypes.map(type => {
            const meta = NODE_META[type];
            if (!meta) return null;
            return <NodeChip key={type} icon={meta.icon} label={meta.label} color={meta.color} />;
          })}
          {(workflow.nodes || []).filter(n => n.type !== 'highlight').length > 4 && (
            <span className="text-[9px] text-muted-foreground px-1 py-0.5">
              +{(workflow.nodes || []).filter(n => n.type !== 'highlight').length - 4} more
            </span>
          )}
        </div>
      )}

      <div className="flex items-center justify-between pt-3 mt-2 border-t border-border">
        <span className="text-[10px] font-medium text-muted-foreground tabular-nums">
          {(workflow.nodes || []).filter(n => n.type !== 'highlight').length} nodes
        </span>
        <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
          <Clock size={10} strokeWidth={2} />
          <span>{fmt(workflow.updatedAt || workflow.createdAt)}</span>
        </div>
      </div>
    </div>
  );
};

// ─── Create card ──────────────────────────────────────────────────────────────
const CreateCard = ({ onClick }) => (
  <button
    onClick={onClick}
    className="group flex flex-col items-center justify-center min-h-[180px] sm:h-52 rounded-lg border-2 border-dashed border-border bg-muted/20 hover:border-muted-foreground/40 hover:bg-muted/30 transition-all duration-200 touch-manipulation"
  >
    <div className="w-10 h-10 rounded-md bg-muted/50 border border-border flex items-center justify-center mb-3 group-hover:border-muted-foreground/30 transition-colors">
      <Plus size={18} className="text-muted-foreground group-hover:text-foreground transition-colors" strokeWidth={2} />
    </div>
    <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">
      New workflow
    </span>
  </button>
);

// ─── Delete confirm modal ─────────────────────────────────────────────────────
const DeleteModal = ({ workflow, onCancel, onConfirm, isDeleting }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
    <div className="rounded-lg border border-border bg-card p-6 w-full max-w-sm shadow-xl animate-in fade-in zoom-in-95 duration-200">
      <div className="flex items-center gap-3 mb-1">
        <div className="w-9 h-9 rounded-md bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0">
          <Trash2 size={16} className="text-red-400" strokeWidth={2} />
        </div>
        <h3 className="text-base font-semibold text-foreground">Delete workflow</h3>
      </div>
      <p className="text-sm text-muted-foreground mb-5 mt-1">
        Are you sure you want to delete <span className="font-semibold text-foreground">"{workflow?.name}"</span>? This cannot be undone.
      </p>
      <div className="flex gap-2 justify-end">
        <button
          onClick={onCancel}
          disabled={isDeleting}
          className="h-9 px-4 text-sm font-medium rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          disabled={isDeleting}
          className="h-9 px-4 text-sm font-medium rounded-md bg-red-600 text-white hover:bg-red-500 transition-colors flex items-center gap-2 disabled:opacity-50"
        >
          {isDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
          {isDeleting ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </div>
  </div>
);

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function Workflows({ onMenuClick }) {
  const navigate = useNavigate();
  const { userData, logout } = useAuth();

  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showLogout, setShowLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null); // { id, name }
  const [isDeleting, setIsDeleting] = useState(false);

  // ─── Load from Firebase ───────────────────────────────────────────────────
  useEffect(() => {
    if (!userData?.apiKey) { setLoading(false); return; }

    const r = ref(db, `workflows/${userData.apiKey}`);
    return onValue(r, (snap) => {
      const data = snap.val();
      if (data) {
        const list = Object.entries(data)
          .map(([id, v]) => ({ id, ...v }))
          .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
        setWorkflows(list);
      } else {
        setWorkflows([]);
      }
      setLoading(false);
    });
  }, [userData?.apiKey]);

  // ─── Delete workflow ──────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!deleteTarget || !userData?.apiKey) return;
    setIsDeleting(true);
    try {
      await remove(ref(db, `workflows/${userData.apiKey}/${deleteTarget.id}`));
      setDeleteTarget(null);
    } catch (err) {
      console.error('Delete failed:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try { await logout(); } catch { setLoggingOut(false); }
  };

  const filtered = workflows.filter(w =>
    !searchQuery
    || w.name.toLowerCase().includes(searchQuery.toLowerCase())
    || (w.description || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <>
      {/* ─── Delete confirm modal ─────────────────────────────────────────── */}
      {deleteTarget && (
        <DeleteModal
          workflow={deleteTarget}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
          isDeleting={isDeleting}
        />
      )}

      {/* ─── Logout modal ────────────────────────────────────────────────── */}
      {showLogout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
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

        {/* ─── Header ────────────────────────────────────────────────────── */}
        <header className="sticky top-0 z-30 flex h-14 min-h-[52px] items-center justify-between border-b border-border bg-background/80 backdrop-blur-md px-4 md:px-6 shrink-0 pt-[env(safe-area-inset-top)]">
          <div className="flex items-center gap-2 md:gap-3">
            <button onClick={onMenuClick} aria-label="Open menu" className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center -ml-1 text-muted-foreground hover:text-foreground transition-colors rounded-md hover:bg-accent active:bg-accent touch-manipulation">
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden md:flex items-center gap-2 rounded-md border border-border bg-card/50 px-2.5 py-1">
              <Workflow size={13} className="text-muted-foreground" strokeWidth={2} />
              <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Workflows</span>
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
              >
                <LogOut size={16} strokeWidth={2} />
              </button>
            </div>
          </div>
        </header>

        {/* ─── Content ───────────────────────────────────────────────────── */}
        <div className="relative z-10 flex-1 overflow-y-auto min-w-0">
          <div className="px-4 md:px-6 py-6 space-y-6 w-full">

            {/* Banner */}
            <div className="relative w-full h-36 sm:h-44 md:h-52 rounded-lg overflow-hidden border border-border">
              <img
                src="https://images.unsplash.com/photo-1558494949-ef010cbdcc31?q=80&w=2034&auto=format&fit=crop"
                alt=""
                className="absolute inset-0 w-full h-full object-cover opacity-30"
              />
              <div className="absolute inset-0 bg-background/85" />
              <div
                className="absolute inset-0 opacity-30"
                style={{
                  backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.3) 1px, transparent 0)`,
                  backgroundSize: '20px 20px',
                }}
              />
              <div className="absolute inset-0 flex flex-col justify-end p-4 sm:p-6">
                <div className="flex flex-wrap items-center gap-2 mb-1.5 sm:mb-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card/80 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                    <CircleDot size={10} className="text-muted-foreground" strokeWidth={2} />
                    {loading ? '…' : `${workflows.length} saved`}
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl md:text-3xl font-semibold text-foreground tracking-tight">Workflows</h1>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  Automate your email logic with a visual node-based canvas.
                </p>
              </div>
            </div>

            {/* KPI row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
              <KpiCard icon={Layers} bg="bg-indigo-500/10" iconColor="text-indigo-400" label="Total workflows" value={loading ? null : workflows.length} loading={loading} />
              <KpiCard icon={PlayCircle} bg="bg-emerald-500/10" iconColor="text-emerald-400" label="Total nodes" value={loading ? null : workflows.reduce((s, w) => s + (w.nodes?.filter(n => n.type !== 'highlight').length || 0), 0)} loading={loading} />
              <KpiCard icon={Send} bg="bg-blue-500/10" iconColor="text-blue-400" label="Send actions" value={loading ? null : workflows.reduce((s, w) => s + (w.nodes?.filter(n => n.type === 'sendAction').length || 0), 0)} loading={loading} />
              <KpiCard icon={Zap} bg="bg-amber-500/10" iconColor="text-amber-400" label="Node types used" value={loading ? null : new Set(workflows.flatMap(w => (w.nodes || []).map(n => n.type).filter(t => t !== 'highlight'))).size} loading={loading} />
            </div>

            {/* Workflows grid */}
            <Card className="rounded-lg border border-border bg-card/50 backdrop-blur-sm shadow-sm overflow-hidden">
              <CardHeader className="px-4 sm:px-5 py-4 border-b border-border flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0 gap-3 sm:gap-4">
                <div className="min-w-0">
                  <CardTitle className="text-base font-semibold text-foreground">All Workflows</CardTitle>
                  <CardDescription className="text-sm mt-0.5">
                    {loading ? 'Loading…' : `${filtered.length} of ${workflows.length} shown`}
                  </CardDescription>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="relative flex items-center">
                    <Search className="absolute left-3 w-4 h-4 text-muted-foreground" strokeWidth={2} />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="Search workflows…"
                      className="h-10 sm:h-9 pl-9 pr-3 w-full sm:w-44 rounded-md border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring touch-manipulation"
                    />
                  </div>
                  <Button
                    onClick={() => navigate('/editor/new')}
                    size="sm"
                    className="h-10 sm:h-9 gap-1.5 touch-manipulation"
                  >
                    <Plus size={14} strokeWidth={2} />
                    New
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="p-4">
                {loading ? (
                  <div className="flex flex-col items-center justify-center h-44 gap-3">
                    <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" strokeWidth={2} />
                    <span className="text-sm text-muted-foreground">Loading workflows…</span>
                  </div>
                ) : filtered.length === 0 && searchQuery ? (
                  <div className="flex flex-col items-center justify-center h-44 gap-4 text-center px-6">
                    <div className="w-12 h-12 rounded-lg bg-muted/50 border border-border flex items-center justify-center">
                      <Search size={20} className="text-muted-foreground" strokeWidth={2} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground mb-1">No results</p>
                      <p className="text-sm text-muted-foreground">No workflows match your search.</p>
                    </div>
                  </div>
                ) : workflows.length === 0 ? (
                  /* Empty state — no saved workflows yet */
                  <div className="flex flex-col items-center justify-center h-56 gap-4 text-center px-6">
                    <div className="w-14 h-14 rounded-xl bg-muted/50 border border-border flex items-center justify-center">
                      <Workflow size={24} className="text-muted-foreground" strokeWidth={1.5} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground mb-1">No workflows yet</p>
                      <p className="text-sm text-muted-foreground max-w-xs">
                        Create your first workflow using the visual canvas editor.
                      </p>
                    </div>
                    <Button onClick={() => navigate('/editor/new')} size="sm" className="gap-1.5">
                      <Plus size={14} strokeWidth={2} />
                      Create workflow
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                    <CreateCard onClick={() => navigate('/editor/new')} />
                    {filtered.map(workflow => (
                      <WorkflowCard
                        key={workflow.id}
                        id={workflow.id}
                        workflow={workflow}
                        onClick={() => navigate(`/editor/${workflow.id}`)}
                        onDelete={() => setDeleteTarget(workflow)}
                      />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

          </div>
        </div>
      </div>
    </>
  );
}
