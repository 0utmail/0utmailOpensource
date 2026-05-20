import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ref, get, remove, update, increment } from 'firebase/database';
import { Loader2, Check, XCircle } from 'lucide-react';
import { db } from '../firebase';

const DotPattern = () => (
  <div
    className="pointer-events-none absolute inset-0 z-0 opacity-[0.25]"
    style={{
      backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.08) 1px, transparent 0)`,
      backgroundSize: '24px 24px',
    }}
  />
);

export default function Unsubscribe() {
  const { workspaceId, newsletterId, subscriberId, token } = useParams();
  const [state, setState] = useState({ status: 'loading', newsletter: null });

  useEffect(() => {
    const run = async () => {
      try {
        const subRef = ref(db, `newsletterSubscribers/${workspaceId}/${newsletterId}/${subscriberId}`);
        const subSnap = await get(subRef);
        if (!subSnap.exists()) {
          setState({ status: 'notfound', newsletter: null });
          return;
        }
        const subscriber = subSnap.val();
        if (!subscriber.unsubscribeToken || subscriber.unsubscribeToken !== token) {
          setState({ status: 'invalid', newsletter: null });
          return;
        }

        const letterRef = ref(db, `newsletters/${workspaceId}/${newsletterId}`);
        const letterSnap = await get(letterRef);
        const newsletter = letterSnap.exists() ? letterSnap.val() : null;

        await remove(subRef);
        await update(letterRef, {
          subscriberCount: increment(-1),
        });

        setState({ status: 'success', newsletter });
      } catch (err) {
        setState({ status: 'error', newsletter: null });
      }
    };

    run();
  }, [workspaceId, newsletterId, subscriberId, token]);

  const renderContent = () => {
    switch (state.status) {
      case 'loading':
        return (
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Processing your request…</p>
          </div>
        );
      case 'success':
        return (
          <div className="flex flex-col items-center text-center gap-4">
            <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Check className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <p className="text-lg font-semibold">You are unsubscribed</p>
              <p className="text-sm text-muted-foreground">
                {state.newsletter?.title ? `You will no longer receive ${state.newsletter.title}.` : 'You will no longer receive these emails.'}
              </p>
            </div>
            <Link to="/" className="text-sm underline text-muted-foreground">
              Return to 0utmail
            </Link>
          </div>
        );
      case 'invalid':
        return (
          <div className="flex flex-col items-center text-center gap-4">
            <div className="w-12 h-12 rounded-full bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center text-yellow-400">
              <XCircle className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <p className="text-lg font-semibold">Invalid link</p>
              <p className="text-sm text-muted-foreground">This unsubscribe URL has expired or is not recognized.</p>
            </div>
          </div>
        );
      case 'notfound':
        return (
          <div className="flex flex-col items-center text-center gap-4">
            <div className="w-12 h-12 rounded-full bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center text-yellow-400">
              <XCircle className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <p className="text-lg font-semibold">Already removed</p>
              <p className="text-sm text-muted-foreground">We could not find your subscription. You may have already unsubscribed.</p>
            </div>
          </div>
        );
      default:
        return (
          <div className="flex flex-col items-center text-center gap-4">
            <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400">
              <XCircle className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <p className="text-lg font-semibold">Something went wrong</p>
              <p className="text-sm text-muted-foreground">We could not process your request. Try again later.</p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#070505] text-[#F2EDED] relative overflow-hidden flex items-center justify-center px-6">
      <DotPattern />
      <div className="relative z-10 w-full max-w-md rounded-3xl border border-white/5 bg-black/40 backdrop-blur-lg p-8">
        <div className="text-center mb-6">
          <span className="text-[11px] uppercase tracking-[0.3em] text-muted-foreground">0utmail</span>
        </div>
        {renderContent()}
      </div>
    </div>
  );
}
