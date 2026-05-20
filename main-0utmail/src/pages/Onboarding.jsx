import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { ref, set } from 'firebase/database';
import {
  Loader2, Code, User, GraduationCap, Briefcase,
  Monitor, Megaphone, ChevronRight, ChevronLeft,
  TerminalSquare, Zap, Check, ArrowRight, Image as ImageIcon,
  CircleDot
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';

// ─── Dot pattern background (same as Home / Workflows) ───────────────────────
const DotPattern = () => (
  <div
    className="pointer-events-none absolute inset-0 z-0 opacity-[0.4]"
    style={{
      backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.15) 1px, transparent 0)`,
      backgroundSize: '24px 24px',
    }}
  />
);

export default function Onboarding() {
  const { currentUser, setUserData } = useAuth();
  const navigate = useNavigate();

  // Wizard State
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');

  // Form State
  const [name, setName] = useState(currentUser?.displayName || '');
  const [photoInput, setPhotoInput] = useState(currentUser?.photoURL || '');
  const [role, setRole] = useState('developer');

  // Animation & Provisioning State
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationComplete, setGenerationComplete] = useState(false);
  const [displayKey, setDisplayKey] = useState('key_****************');
  const [displayCredit, setDisplayCredit] = useState(0);
  const [successAnim, setSuccessAnim] = useState(false);

  const [pendingUserData, setPendingUserData] = useState(null);

  const displayPhoto = photoInput.trim() !== ''
    ? photoInput
    : `https://ui-avatars.com/api/?name=${name || 'User'}&background=27272a&color=fff`;

  const roles = [
    { id: 'developer', label: 'Developer', icon: Code },
    { id: 'student', label: 'Student', icon: GraduationCap },
    { id: 'teacher', label: 'Teacher', icon: Briefcase },
    { id: 'marketer', label: 'Creator', icon: Megaphone },
    { id: 'it', label: 'IT Pro', icon: Monitor },
    { id: 'normal', label: 'Other', icon: User },
  ];

  const generateApiKey = () => {
    const part1 = Math.random().toString(36).substring(2, 11);
    const part2 = Date.now().toString(36).substring(2, 10);
    return `key_${part1}_${part2}`;
  };

  const handleNextStep1 = (e) => {
    e.preventDefault();
    if (!name.trim()) return setError("Please enter your name.");
    setError('');
    setStep(2);
  };

  const handleNextStep2 = (e) => {
    e.preventDefault();
    setError('');
    setStep(3);
  };

  const performFirebaseSave = async () => {
    const newApiKey = generateApiKey();
    const now = new Date().toISOString();

    const keyData = {
      owner: name,
      uid: currentUser.uid,
      email: currentUser.email || currentUser.phoneNumber || 'unknown',
      photoURL: displayPhoto,
      credit: 1000,
      createdAt: now,
    };
    await set(ref(db, `/${newApiKey}`), keyData);

    const analyticsData = {
      role: role,
      uid: currentUser.uid,
      registeredAt: now,
    };
    await set(ref(db, `/analytics/${newApiKey}`), analyticsData);

    await set(ref(db, `/users/${currentUser.uid}`), {
      apiKey: newApiKey
    });

    return { newApiKey, keyData };
  };

  const handleProvision = async () => {
    setIsGenerating(true);
    setError('');

    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const shuffler = setInterval(() => {
      setDisplayKey('key_' + Array(16).fill(0).map(() => chars[Math.floor(Math.random() * chars.length)]).join(''));
    }, 40);

    let currentCredit = 0;
    const counter = setInterval(() => {
      currentCredit += 20;
      if (currentCredit >= 1000) currentCredit = 1000;
      setDisplayCredit(currentCredit);
    }, 40);

    try {
      const [saveResult] = await Promise.all([
        performFirebaseSave(),
        new Promise(res => setTimeout(res, 2500))
      ]);

      clearInterval(shuffler);
      clearInterval(counter);

      setDisplayKey(saveResult.newApiKey);
      setDisplayCredit(1000);

      setPendingUserData({ apiKey: saveResult.newApiKey, ...saveResult.keyData });

      setIsGenerating(false);
      setGenerationComplete(true);

    } catch (err) {
      console.error(err);
      clearInterval(shuffler);
      clearInterval(counter);
      setIsGenerating(false);
      setDisplayKey('ERR_GENERATION_FAILED');
      setError("Failed to generate Workspace. Please try again.");
    }
  };

  const handleStart = () => {
    setSuccessAnim(true);

    setTimeout(() => {
      if (pendingUserData) {
        setUserData(pendingUserData);
      }
      navigate('/');
    }, 1000);
  };

  return (
    <>
      {/* Success full-screen overlay */}
      <div className={`fixed inset-0 bg-emerald-500 z-50 transition-all duration-700 pointer-events-none flex items-center justify-center ${successAnim ? 'opacity-20 scale-100 blur-xl' : 'opacity-0 scale-50 blur-none'}`} />

      <div className={`relative flex flex-col min-w-0 flex-1 min-h-screen bg-background transition-all duration-700 ${successAnim ? 'scale-95 opacity-0' : 'scale-100 opacity-100'}`}>
        <DotPattern />

        {/* Header — same structure as Home / Workflows */}
        <header className="sticky top-0 z-30 flex h-14 min-h-[52px] items-center justify-between border-b border-border bg-background/80 backdrop-blur-md px-4 md:px-6 shrink-0 pt-[env(safe-area-inset-top)]">
          <div className="flex items-center gap-2 md:gap-3">
            <div className="hidden md:flex items-center gap-2 rounded-md border border-border bg-card/50 px-2.5 py-1">
              <CircleDot size={13} className="text-muted-foreground" strokeWidth={2} />
              <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Workspace Setup</span>
            </div>
            <span className="md:hidden text-sm font-medium text-foreground">Workspace Setup</span>
          </div>
          <div className="w-10" />
        </header>

        {/* Content — same padding and flow as Home / Workflows */}
        <div className="relative z-10 flex-1 overflow-y-auto min-w-0">
          <div className="px-4 md:px-6 py-6 flex flex-col items-center">
            <div className="w-full max-w-xl space-y-6">

              {/* Stepper */}
              <div className="flex items-center gap-2 text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                <span className={step >= 1 ? 'text-foreground' : ''}>01. Profile</span>
                <span>/</span>
                <span className={step >= 2 ? 'text-foreground' : ''}>02. Role</span>
                <span>/</span>
                <span className={step >= 3 ? 'text-foreground' : ''}>03. Provision</span>
              </div>

              {error && (
                <div className="flex items-center gap-2 rounded-md border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                  {error}
                </div>
              )}

              {/* Step 1: Profile */}
              <Card className={`rounded-lg border border-border bg-card/50 backdrop-blur-sm shadow-sm overflow-hidden transition-all duration-500 ${step === 1 ? 'opacity-100 block' : 'opacity-0 hidden'}`}>
                <CardHeader className="px-4 sm:px-5 py-4 border-b border-border space-y-0">
                  <CardTitle className="text-base font-semibold text-foreground">Verify details</CardTitle>
                  <CardDescription className="text-sm mt-0.5">Confirm your workspace owner identity.</CardDescription>
                </CardHeader>
                <CardContent className="p-4 sm:p-5">
                  <form onSubmit={handleNextStep1} className="space-y-6">
                    <div className="flex items-start gap-5 p-5 rounded-lg border border-border bg-muted/30">
                      <img
                        src={displayPhoto}
                        alt="Profile"
                        className="w-16 h-16 rounded-md border border-border object-cover shrink-0"
                        onError={(e) => {
                          e.target.src = `https://ui-avatars.com/api/?name=${name || 'User'}&background=27272a&color=fff`;
                        }}
                      />
                      <div className="flex-1 space-y-4 min-w-0">
                        <div className="space-y-1.5">
                          <label className="block text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Owner Name</label>
                          <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Enter name..."
                            autoFocus
                            className="w-full h-9 rounded-md border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="flex items-center gap-1.5 text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                            Avatar URL <span className="text-muted-foreground/70">(Optional)</span>
                          </label>
                          <div className="relative flex items-center">
                            <ImageIcon className="absolute left-3 w-4 h-4 text-muted-foreground pointer-events-none" />
                            <input
                              type="url"
                              value={photoInput}
                              onChange={(e) => setPhotoInput(e.target.value)}
                              placeholder="https://..."
                              className="w-full h-9 rounded-md border border-border bg-background pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-end pt-2">
                      <Button type="submit" size="sm" className="gap-1.5">
                        Continue <ChevronRight size={14} strokeWidth={2} />
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>

              {/* Step 2: Role */}
              <Card className={`rounded-lg border border-border bg-card/50 backdrop-blur-sm shadow-sm overflow-hidden transition-all duration-500 ${step === 2 ? 'opacity-100 block' : 'opacity-0 hidden'}`}>
                <CardHeader className="px-4 sm:px-5 py-4 border-b border-border space-y-0">
                  <CardTitle className="text-base font-semibold text-foreground">Select your role</CardTitle>
                  <CardDescription className="text-sm mt-0.5">This optimizes your default dashboard widgets.</CardDescription>
                </CardHeader>
                <CardContent className="p-4 sm:p-5">
                  <form onSubmit={handleNextStep2} className="space-y-6">
                    <div className="flex flex-wrap gap-2.5">
                      {roles.map((r) => {
                        const Icon = r.icon;
                        const isSelected = role === r.id;
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setRole(r.id)}
                            className={`inline-flex items-center gap-2 px-4 py-2 rounded-md border text-xs font-medium transition-colors touch-manipulation ${
                              isSelected
                                ? 'bg-foreground text-background border-foreground'
                                : 'bg-transparent border-border text-muted-foreground hover:bg-accent hover:text-foreground hover:border-muted-foreground/40'
                            }`}
                          >
                            <Icon size={14} className={isSelected ? 'text-background' : 'text-muted-foreground'} strokeWidth={2} />
                            {r.label}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex justify-between items-center pt-4 border-t border-border">
                      <Button type="button" variant="ghost" size="sm" onClick={() => setStep(1)} className="min-h-9 min-w-9 p-0">
                        <ChevronLeft size={16} strokeWidth={2} />
                      </Button>
                      <Button type="submit" size="sm" className="gap-1.5">
                        Continue <ChevronRight size={14} strokeWidth={2} />
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>

              {/* Step 3: Provision */}
              <Card className={`rounded-lg border border-border bg-card/50 backdrop-blur-sm shadow-sm overflow-hidden transition-all duration-500 ${step === 3 ? 'opacity-100 block' : 'opacity-0 hidden'}`}>
                <CardHeader className="px-4 sm:px-5 py-4 border-b border-border space-y-0">
                  <CardTitle className="text-base font-semibold text-foreground">Provision Workspace</CardTitle>
                  <CardDescription className="text-sm mt-0.5">Generate your master API key and initial credits.</CardDescription>
                </CardHeader>
                <CardContent className="p-4 sm:p-5 space-y-6">
                  <div className="rounded-lg border border-border bg-background p-4 font-mono text-xs relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500/50 rounded-l" />
                    <div className="pl-4 space-y-3">
                      <div className="flex justify-between items-center border-b border-border border-dashed pb-2">
                        <span className="text-muted-foreground">API_KEY</span>
                        <span className={`tracking-wider truncate max-w-[200px] sm:max-w-none ${generationComplete ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'}`}>
                          {displayKey}
                        </span>
                      </div>
                      <div className="flex justify-between items-center border-b border-border border-dashed pb-2">
                        <span className="text-muted-foreground">CREDIT_BALANCE</span>
                        <div className="flex items-center gap-2 text-foreground">
                          {generationComplete && <Zap size={12} className="text-amber-500 shrink-0" strokeWidth={2} />}
                          <span className="tabular-nums">{displayCredit.toString().padStart(4, '0')}</span>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">STATUS</span>
                        <span className={`inline-flex items-center gap-2 ${generationComplete ? 'text-emerald-600 dark:text-emerald-400' : isGenerating ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'}`}>
                          {isGenerating && <Loader2 size={12} className="animate-spin shrink-0" strokeWidth={2} />}
                          {generationComplete && <Check size={12} className="shrink-0" strokeWidth={2} />}
                          {generationComplete ? 'OK' : isGenerating ? 'PROVISIONING...' : 'PENDING'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    {!generationComplete ? (
                      <Button
                        onClick={handleProvision}
                        disabled={isGenerating}
                        className="w-full gap-2"
                      >
                        {isGenerating ? <Loader2 size={14} className="animate-spin" strokeWidth={2} /> : <TerminalSquare size={14} strokeWidth={2} />}
                        {isGenerating ? 'Generating...' : 'Generate Keys'}
                      </Button>
                    ) : (
                      <Button
                        onClick={handleStart}
                        className="w-full gap-2 bg-emerald-600 hover:bg-emerald-500 text-white"
                      >
                        Start Workspace <ArrowRight size={14} strokeWidth={2} />
                      </Button>
                    )}
                  </div>

                  {!isGenerating && !generationComplete && (
                    <div className="text-center">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors"
                      >
                        Go Back
                      </button>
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
