import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { ref, onValue, set } from 'firebase/database';
import {
  Menu, LogOut, ArrowLeft, Loader2, Users, Search, Plus, Trash2, X, AlertCircle, CheckCircle2
} from 'lucide-react';

const DotPattern = () => (
  <div
    className="pointer-events-none absolute inset-0 z-0 opacity-[0.4]"
    style={{
      backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.15) 1px, transparent 0)`,
      backgroundSize: '24px 24px',
    }}
  />
);

const Toast = ({ message, type, onClose }) => {
  if (!message) return null;
  return (
    <div className="fixed bottom-6 right-6 z-50">
      <div className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-xl border ${
        type === 'error' ? 'bg-card border-red-500/20 text-red-600 dark:text-red-400' : 'bg-card border-green-500/20 text-green-600 dark:text-green-400'
      }`}>
        {type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
        <span className="text-sm font-medium">{message}</span>
        <button onClick={onClose} className="ml-2 text-muted-foreground hover:text-foreground transition-colors p-1 rounded">
          <X size={16} />
        </button>
      </div>
    </div>
  );
};

export default function AudienceView({ onMenuClick }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { userData, logout } = useAuth();

  // State
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [searchQuery, setSearchQuery] = useState('');

  const triggerToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: 'success' }), 3000);
  };

  // Fetch specific audience
  useEffect(() => {
    if (!userData?.apiKey || !id) return;
    const groupRef = ref(db, `audiences/${userData.apiKey}/${id}`);

    const unsubscribe = onValue(groupRef, (snapshot) => {
      if (snapshot.exists()) {
        setGroup({ id, ...snapshot.val() });
      } else {
        setGroup(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [userData, id]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } catch (error) {
      console.error("Failed to log out", error);
      setIsLoggingOut(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (!window.confirm("Are you sure you want to completely delete this audience?")) return;
    try {
      await set(ref(db, `audiences/${userData.apiKey}/${id}`), null);
      navigate('/audience');
    } catch (err) {
      console.error(err);
      triggerToast("Failed to delete group.", "error");
    }
  };

  const removeContact = async (indexToRemove) => {
    if (!window.confirm("Remove this contact?")) return;
    try {
      const updatedContacts = group.contacts.filter((_, idx) => idx !== indexToRemove);
      await set(ref(db, `audiences/${userData.apiKey}/${id}/contacts`), updatedContacts);
      triggerToast("Contact removed", "success");
    } catch (err) {
      console.error(err);
      triggerToast("Failed to remove contact", "error");
    }
  };

  // Filter contacts based on search
  const filteredContacts = group?.contacts?.filter(c => {
    if (!searchQuery) return true;
    const vals = Object.values(c).join(" ").toLowerCase();
    return vals.includes(searchQuery.toLowerCase());
  }) || [];

  const columns = group?.contacts?.length > 0 ? Object.keys(group.contacts[0]) : [];

  return (
    <>
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="rounded-lg border border-border bg-card p-6 w-full max-w-sm shadow-xl mx-4">
            <h3 className="text-base font-semibold text-foreground mb-1">Sign out</h3>
            <p className="text-sm text-muted-foreground mb-5">Are you sure you want to sign out?</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setShowLogoutConfirm(false)} disabled={isLoggingOut} className="px-4 py-2 rounded-md text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors disabled:opacity-50">Cancel</button>
              <button onClick={handleLogout} disabled={isLoggingOut} className="flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 min-w-[100px]">
                {isLoggingOut ? <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} /> : 'Sign out'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="relative flex-1 flex flex-col min-w-0 min-h-screen bg-background">
        <DotPattern />
        <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

        <header className="sticky top-0 z-30 flex h-14 min-h-[52px] items-center justify-between border-b border-border bg-background/80 backdrop-blur-md px-4 md:px-6 shrink-0 pt-[env(safe-area-inset-top)]">
          <div className="flex items-center gap-2">
            {onMenuClick && (
              <button onClick={onMenuClick} aria-label="Open menu" className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors">
                <Menu className="w-5 h-5" strokeWidth={2} />
              </button>
            )}
            <button onClick={() => navigate('/audience')} className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors min-h-[44px] items-center">
              <ArrowLeft size={16} strokeWidth={2} /> Back to Audiences
            </button>
          </div>
        </header>

        <main className="relative z-10 flex-1 overflow-y-auto px-4 md:px-6 py-6">
          <div className="w-full max-w-4xl mx-auto">
            {loading ? (
              <div className="flex items-center justify-center h-40">
                <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" strokeWidth={2} />
              </div>
            ) : !group ? (
              <div className="flex flex-col items-center justify-center h-40 text-center gap-3">
                <AlertCircle className="w-10 h-10 text-red-500" strokeWidth={2} />
                <h2 className="text-foreground font-semibold text-lg">Group not found</h2>
                <button onClick={() => navigate('/audience')} className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Go back</button>
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 justify-between items-start sm:items-end mb-6 p-5 rounded-lg border border-border bg-card">
                  <div className="flex items-center gap-4">
                    {group.iconType === 'url' ? (
                      <img src={group.icon} alt={group.name} className="w-14 h-14 rounded-md object-cover border border-border" />
                    ) : (
                      <div className="w-14 h-14 rounded-md bg-muted/50 border border-border flex items-center justify-center text-2xl">
                        {group.icon}
                      </div>
                    )}
                    <div>
                      <h1 className="text-xl font-semibold text-foreground tracking-tight">{group.name}</h1>
                      <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1.5"><Users size={14} strokeWidth={2} /> {group.contacts?.length || 0} contacts</span>
                        <span>•</span>
                        <span>Created {new Date(group.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  <button onClick={handleDeleteGroup} className="h-9 px-4 text-sm font-medium text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20 rounded-md hover:bg-red-500/20 transition-colors flex items-center gap-2">
                    <Trash2 size={16} strokeWidth={2} /> Delete
                  </button>
                </div>

                <div className="mb-4">
                  <div className="relative w-full max-w-xs">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" strokeWidth={2} />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search contacts…"
                      className="w-full h-9 pl-9 pr-4 rounded-md border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-border bg-card overflow-hidden">
                  <div className="overflow-x-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
                    <table className="w-full min-w-[500px] border-collapse text-left">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {columns.map((col, i) => (
                            <th key={i} className="h-10 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                              {col}
                            </th>
                          ))}
                          <th className="h-10 w-16" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {filteredContacts.length > 0 ? (
                          filteredContacts.map((contact, rowIndex) => {
                            const originalIndex = group.contacts.indexOf(contact);
                            return (
                              <tr key={rowIndex} className="group hover:bg-muted/20 transition-colors">
                                {columns.map((col) => (
                                  <td key={col} className="px-4 py-3 text-sm text-foreground font-medium whitespace-nowrap">
                                    {contact[col] || '—'}
                                  </td>
                                ))}
                                <td className="px-4 py-3 text-right">
                                  <button onClick={() => removeContact(originalIndex)} className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-muted-foreground hover:text-red-500 hover:bg-red-500/10 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all">
                                    <Trash2 size={16} strokeWidth={2} />
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td colSpan={columns.length + 1} className="px-4 py-8 text-center text-sm text-muted-foreground">
                              No contacts match your search.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </>
  );
}
