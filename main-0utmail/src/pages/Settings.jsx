import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { ref, update } from 'firebase/database';
import { toast } from 'sonner';
import {
  Menu, User, Image as ImageIcon, Mail, CalendarDays,
  Loader2, Save, Copy, Check
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';

const DotPattern = () => (
  <div
    className="pointer-events-none absolute inset-0 z-0 opacity-[0.4]"
    style={{
      backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.15) 1px, transparent 0)`,
      backgroundSize: '24px 24px',
    }}
  />
);

const fmtDate = (isoString) => {
  if (!isoString) return '—';
  return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(isoString));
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

export default function Settings({ onMenuClick }) {
  const { userData, setUserData } = useAuth();
  const [owner, setOwner] = useState(userData?.owner ?? '');
  const [photoURL, setPhotoURL] = useState(userData?.photoURL ?? '');
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    setOwner(userData?.owner ?? '');
    setPhotoURL(userData?.photoURL ?? '');
  }, [userData]);

  useEffect(() => {
    const changed =
      (owner?.trim() || '') !== (userData?.owner ?? '') ||
      (photoURL?.trim() || '') !== (userData?.photoURL ?? '');
    setHasChanges(changed);
  }, [owner, photoURL, userData?.owner, userData?.photoURL]);

  const handleSave = async () => {
    if (!userData?.apiKey) {
      toast.error('Cannot save', { description: 'No workspace found.' });
      return;
    }
    if (!owner?.trim()) {
      toast.error('Validation failed', { description: 'Name is required.' });
      return;
    }

    setSaving(true);
    try {
      const keyRef = ref(db, userData.apiKey);
      const updates = {
        owner: owner.trim(),
        photoURL: photoURL.trim() || null,
      };
      await update(keyRef, updates);

      setUserData(prev => (prev ? { ...prev, ...updates } : prev));
      toast.success('Profile updated', { description: 'Your account info has been saved.' });
    } catch (err) {
      console.error(err);
      toast.error('Failed to save', { description: err?.message || 'Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const displayPhoto =
    photoURL?.trim() ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(owner || 'U')}&background=27272a&color=fff&bold=true`;

  return (
    <div className="relative flex flex-col min-w-0 flex-1 min-h-screen bg-background">
      <DotPattern />

      {/* Header */}
      <header className="sticky top-0 z-30 flex h-14 min-h-[52px] items-center justify-between border-b border-border bg-background/80 backdrop-blur-md px-4 md:px-6 shrink-0 pt-[env(safe-area-inset-top)]">
        <div className="flex items-center gap-2 md:gap-3">
          <button
            onClick={onMenuClick}
            aria-label="Open menu"
            className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center -ml-1 text-muted-foreground hover:text-foreground transition-colors rounded-md hover:bg-accent active:bg-accent touch-manipulation"
          >
            <Menu className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold text-foreground">Settings</h1>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto min-w-0">
        <div className="px-4 md:px-6 py-6 space-y-6 max-w-2xl">
          {/* Profile Card */}
          <Card className="border-border bg-card/50 backdrop-blur-sm rounded-lg border shadow-sm">
            <CardHeader>
              <CardTitle className="text-base font-semibold text-foreground">Account</CardTitle>
              <CardDescription>View and edit your profile information.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Avatar preview + editable fields */}
              <div className="flex flex-col sm:flex-row gap-6">
                <div className="flex flex-col items-center sm:items-start gap-3">
                  <img
                    src={displayPhoto}
                    alt="Profile"
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl border border-border object-cover shrink-0 shadow-md"
                    onError={(e) => {
                      e.target.src = `https://ui-avatars.com/api/?name=U&background=27272a&color=fff`;
                    }}
                  />
                  <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                    Profile picture
                  </p>
                </div>

                <div className="flex-1 space-y-4 min-w-0">
                  <div className="space-y-2">
                    <label className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                      <User size={12} />
                      Display name
                    </label>
                    <input
                      type="text"
                      value={owner}
                      onChange={(e) => setOwner(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring focus:border-transparent"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                      <ImageIcon size={12} />
                      Profile picture URL
                    </label>
                    <input
                      type="url"
                      value={photoURL}
                      onChange={(e) => setPhotoURL(e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring focus:border-transparent font-mono text-xs"
                    />
                  </div>

                  {hasChanges && (
                    <Button
                      onClick={handleSave}
                      disabled={saving}
                      size="sm"
                      className="gap-2"
                    >
                      {saving ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      {saving ? 'Saving...' : 'Save changes'}
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Read-only info */}
          <Card className="border-border bg-card/50 backdrop-blur-sm rounded-lg border shadow-sm">
            <CardHeader>
              <CardTitle className="text-base font-semibold text-foreground">Workspace info</CardTitle>
              <CardDescription>These values cannot be changed from Settings.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-md bg-muted/50 border border-border mt-0.5 shrink-0">
                  <Mail size={12} className="text-muted-foreground" strokeWidth={2} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] text-muted-foreground mb-0.5 font-medium uppercase tracking-wider">
                    Email
                  </p>
                  <p className="text-sm font-medium text-foreground truncate">{userData?.email ?? '—'}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 rounded-md bg-muted/50 border border-border mt-0.5 shrink-0">
                  <CalendarDays size={12} className="text-muted-foreground" strokeWidth={2} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] text-muted-foreground mb-0.5 font-medium uppercase tracking-wider">
                    Member since
                  </p>
                  <p className="text-sm font-medium text-foreground">{fmtDate(userData?.createdAt)}</p>
                </div>
              </div>

              <CopyField label="API Key" value={userData?.apiKey} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
