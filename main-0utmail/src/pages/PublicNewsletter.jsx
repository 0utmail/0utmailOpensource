import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ref, get, push, increment, update } from 'firebase/database';
import { db } from '../firebase';
import { Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { generateToken } from '../lib/newsletterUtils';

const DotPattern = () => (
  <div
    className="pointer-events-none absolute inset-0 z-0 opacity-[0.25]"
    style={{
      backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.1) 1px, transparent 0)`,
      backgroundSize: '26px 26px',
    }}
  />
);

export default function PublicNewsletter() {
  const { slug } = useParams();
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ email: '', name: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const slugRef = ref(db, `newsletterPublicSlugs/${slug}`);
        const slugSnap = await get(slugRef);
        if (!slugSnap.exists()) {
          setPage(null);
          return;
        }
        const { apiKey, newsletterId } = slugSnap.val();
        const pageRef = ref(db, `newsletters/${apiKey}/${newsletterId}`);
        const pageSnap = await get(pageRef);
        if (!pageSnap.exists()) {
          setPage(null);
          return;
        }
        setPage({ apiKey, newsletterId, ...pageSnap.val() });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [slug]);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!page) return;
    const email = form.email.trim().toLowerCase();
    if (!email) {
      toast.error('Email required');
      return;
    }
    setSubmitting(true);
    try {
      const subRef = ref(db, `newsletterSubscribers/${page.apiKey}/${page.newsletterId}`);
      await push(subRef, {
        email,
        name: form.name.trim() || null,
        subscribedAt: new Date().toISOString(),
        source: 'public',
        unsubscribeToken: generateToken(),
      });
      await update(ref(db, `newsletters/${page.apiKey}/${page.newsletterId}`), {
        subscriberCount: increment(1),
      });
      toast.success('Subscribed. Check your inbox soon.');
      setForm({ email: '', name: '' });
    } catch (err) {
      toast.error(err.message || 'Failed to subscribe');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090707] flex items-center justify-center text-foreground">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!page) {
    return (
      <div className="min-h-screen bg-[#090707] text-[#F2EDED] flex flex-col items-center justify-center text-center px-6">
        <DotPattern />
        <div className="relative z-10 space-y-4 max-w-lg">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1 text-xs uppercase tracking-widest text-white/70">
            <Sparkles size={14} /> Newsletter offline
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">This page is not available</h1>
          <p className="text-sm text-white/70">
            The link you followed is invalid or the newsletter was unpublished.
          </p>
          <Link to="/" className="inline-flex items-center gap-2 rounded-md border border-white/20 px-4 py-2 text-sm">
            Back to 0utmail
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070505] text-[#F2EDED] relative overflow-hidden">
      <DotPattern />
      <img
        src={page.heroImage}
        alt=""
        className="absolute inset-0 w-full h-full object-cover opacity-20"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/70 to-black/95" />

      <div className="relative z-10 max-w-4xl mx-auto px-6 py-20 flex flex-col gap-10">
        <div className="space-y-4">
          <span
            className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-1 text-[11px] uppercase tracking-[0.3em]"
            style={{ color: page.accentColor, borderColor: `${page.accentColor}60` }}
          >
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: page.accentColor }} />
            Newsletter
          </span>
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight max-w-3xl">
            {page.title}
          </h1>
          <p className="text-base text-white/80 max-w-2xl">
            {page.tagline}
          </p>
        </div>

        <form onSubmit={handleSubscribe} className="grid gap-4 md:grid-cols-[2fr_1fr]">
          <div className="grid gap-3">
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="you@example.com"
              className="h-12 rounded-md border border-white/20 bg-black/40 px-4 text-sm text-white placeholder:text-white/50 focus:outline-none focus:ring-2"
            />
            <input
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="Your name (optional)"
              className="h-12 rounded-md border border-white/20 bg-black/40 px-4 text-sm text-white placeholder:text-white/50 focus:outline-none focus:ring-2"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="h-12 rounded-md text-sm font-semibold tracking-wide uppercase"
            style={{ backgroundColor: page.accentColor, color: '#050303' }}
          >
            {submitting ? 'Joining…' : 'Get updates'}
          </button>
        </form>

        <p className="text-xs text-white/60">
          Powered by <Link to="/" className="underline">0utmail</Link> · Unsubscribe any time.
        </p>
      </div>
    </div>
  );
}
