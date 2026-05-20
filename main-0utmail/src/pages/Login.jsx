import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, googleProvider } from '../firebase';
import { signInWithPopup, RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { Mail, Phone, ArrowRight, Loader2, ShieldCheck, CircleDot } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';

const LOGIN_IMAGE_URL = "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop";

// ─── Dot pattern background (same as Home / Workflows / Onboarding) ──────────
const DotPattern = () => (
  <div
    className="pointer-events-none absolute inset-0 z-0 opacity-[0.4]"
    style={{
      backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.15) 1px, transparent 0)`,
      backgroundSize: '24px 24px',
    }}
  />
);

export default function Login() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [loginMethod, setLoginMethod] = useState('google');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState(null);

  useEffect(() => {
    if (!window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible',
      });
    }
  }, []);

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setError('');
      await signInWithPopup(auth, googleProvider);
      navigate('/');
    } catch (err) {
      setError('Failed to log in with Google.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendPhoneCode = async (e) => {
    e.preventDefault();
    if (!phoneNumber) return setError("Please enter a phone number");

    try {
      setLoading(true);
      setError('');
      const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+${phoneNumber}`;
      const appVerifier = window.recaptchaVerifier;
      const confirmation = await signInWithPhoneNumber(auth, formattedPhone, appVerifier);
      setConfirmationResult(confirmation);
    } catch (err) {
      setError('Failed to send SMS. Ensure phone number includes country code (e.g., +1).');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyPhoneCode = async (e) => {
    e.preventDefault();
    if (!verificationCode) return setError("Please enter the code");

    try {
      setLoading(true);
      setError('');
      await confirmationResult.confirm(verificationCode);
      navigate('/');
    } catch (err) {
      setError('Invalid verification code.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div id="recaptcha-container" aria-hidden="true" />

      <div className="relative flex flex-col min-w-0 flex-1 min-h-screen bg-background">
        <DotPattern />

        {/* Header — same structure as Home / Workflows / Onboarding */}
        <header className="sticky top-0 z-30 flex h-14 min-h-[52px] items-center justify-between border-b border-border bg-background/80 backdrop-blur-md px-4 md:px-6 shrink-0 pt-[env(safe-area-inset-top)]">
          <div className="flex items-center gap-2 md:gap-3">
            <div className="hidden md:flex items-center gap-2 rounded-md border border-border bg-card/50 px-2.5 py-1">
              <CircleDot size={13} className="text-muted-foreground" strokeWidth={2} />
              <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">0utmail</span>
            </div>
            <span className="md:hidden text-sm font-medium text-foreground">0utmail</span>
          </div>
          <div className="w-10" />
        </header>

        <div className="relative z-10 flex-1 overflow-y-auto min-w-0">
          <div className="px-4 md:px-6 py-6 flex flex-col items-center">
            <div className="w-full max-w-2xl space-y-6">

              {/* Hero / Banner — same pattern as Home / Workflows */}
              <div className="relative w-full h-36 sm:h-44 md:h-52 rounded-lg overflow-hidden border border-border">
                <img
                  src={LOGIN_IMAGE_URL}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover opacity-40"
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
                  <div className="flex items-center gap-2 mb-1.5 sm:mb-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card/80 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                      <ShieldCheck size={10} className="text-green-500 shrink-0" strokeWidth={2} />
                      Secure sign-in
                    </span>
                  </div>
                  <h1 className="text-xl sm:text-2xl md:text-3xl font-semibold text-foreground tracking-tight">Welcome to 0utmail</h1>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-md">
                    Automate, track, and scale your email workflows with the next generation sending platform.
                  </p>
                </div>
              </div>

              {/* Sign-in Card */}
              <Card className="rounded-lg border border-border bg-card/50 backdrop-blur-sm shadow-sm overflow-hidden">
                <CardHeader className="px-4 sm:px-5 py-4 border-b border-border space-y-0">
                  <CardTitle className="text-base font-semibold text-foreground">Sign in</CardTitle>
                  <CardDescription className="text-sm mt-0.5">Access your workspace and workflows.</CardDescription>
                </CardHeader>
                <CardContent className="p-4 sm:p-5 space-y-6">

                  {error && (
                    <div className="flex items-center gap-2 rounded-md border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse shrink-0" />
                      {error}
                    </div>
                  )}

                  {/* Login method toggle */}
                  <div className="flex gap-0.5 p-0.5 rounded-md border border-border bg-muted/30">
                    <button
                      type="button"
                      onClick={() => { setLoginMethod('google'); setConfirmationResult(null); setError(''); }}
                      className={`flex-1 flex items-center justify-center gap-2 h-10 rounded-md text-sm font-medium transition-colors touch-manipulation ${
                        loginMethod === 'google'
                          ? 'bg-background text-foreground border border-border shadow-sm'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Mail size={16} strokeWidth={2} /> Provider
                    </button>
                    <button
                      type="button"
                      onClick={() => { setLoginMethod('phone'); setError(''); }}
                      className={`flex-1 flex items-center justify-center gap-2 h-10 rounded-md text-sm font-medium transition-colors touch-manipulation ${
                        loginMethod === 'phone'
                          ? 'bg-background text-foreground border border-border shadow-sm'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Phone size={16} strokeWidth={2} /> SMS Code
                    </button>
                  </div>

                  {/* Google login */}
                  {loginMethod === 'google' && (
                    <Button
                      onClick={handleGoogleLogin}
                      disabled={loading}
                      className="w-full h-11 gap-3"
                    >
                      {loading ? (
                        <Loader2 size={18} className="animate-spin" strokeWidth={2} />
                      ) : (
                        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
                          <path d="M12.0003 4.75C13.7703 4.75 15.3553 5.36002 16.6053 6.54998L20.0303 3.125C17.9502 1.19 15.2353 0 12.0003 0C7.31028 0 3.25527 2.69 1.28027 6.60998L5.27028 9.70498C6.21525 6.86002 8.87028 4.75 12.0003 4.75Z" fill="#EA4335" />
                          <path d="M23.49 12.275C23.49 11.49 23.415 10.73 23.3 10H12V14.51H18.47C18.18 15.99 17.34 17.25 16.08 18.1L19.945 21.1C22.2 19.01 23.49 15.92 23.49 12.275Z" fill="#4285F4" />
                          <path d="M5.26498 14.2949C5.02498 13.5699 4.88501 12.7999 4.88501 11.9999C4.88501 11.1999 5.01998 10.4299 5.26498 9.7049L1.275 6.60986C0.46 8.22986 0 10.0599 0 11.9999C0 13.9399 0.46 15.7699 1.28 17.3899L5.26498 14.2949Z" fill="#FBBC05" />
                          <path d="M12.0004 24.0001C15.2404 24.0001 17.9654 22.935 19.9454 21.095L16.0804 18.095C15.0054 18.82 13.6204 19.245 12.0004 19.245C8.8704 19.245 6.21537 17.135 5.26538 14.29L1.27539 17.385C3.25539 21.31 7.3104 24.0001 12.0004 24.0001Z" fill="#34A853" />
                        </svg>
                      )}
                      Sign in with Google
                    </Button>
                  )}

                  {/* Phone login */}
                  {loginMethod === 'phone' && (
                    <div className="space-y-4">
                      {!confirmationResult ? (
                        <form onSubmit={handleSendPhoneCode} className="space-y-4">
                          <div className="space-y-1.5">
                            <label className="block text-xs font-medium text-muted-foreground">Phone Number</label>
                            <input
                              type="tel"
                              placeholder="+1 (555) 000-0000"
                              value={phoneNumber}
                              onChange={(e) => setPhoneNumber(e.target.value)}
                              className="w-full h-10 rounded-md border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                            />
                          </div>
                          <Button type="submit" disabled={loading} className="w-full gap-2">
                            {loading ? <Loader2 size={16} className="animate-spin" strokeWidth={2} /> : null}
                            {loading ? 'Sending…' : 'Send Code'}
                          </Button>
                        </form>
                      ) : (
                        <form onSubmit={handleVerifyPhoneCode} className="space-y-4">
                          <div className="space-y-1.5">
                            <label className="block text-xs font-medium text-muted-foreground">Verification Code</label>
                            <input
                              type="text"
                              placeholder="Enter 6-digit code"
                              value={verificationCode}
                              onChange={(e) => setVerificationCode(e.target.value)}
                              className="w-full h-10 rounded-md border border-border bg-background px-3 text-sm tracking-widest text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring font-mono"
                            />
                          </div>
                          <Button type="submit" disabled={loading} className="w-full gap-2">
                            {loading ? <Loader2 size={16} className="animate-spin" strokeWidth={2} /> : <ArrowRight size={16} strokeWidth={2} />}
                            {loading ? 'Verifying…' : 'Verify & Log in'}
                          </Button>
                          <button
                            type="button"
                            onClick={() => setConfirmationResult(null)}
                            className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors py-2"
                          >
                            Use a different number
                          </button>
                        </form>
                      )}
                    </div>
                  )}

                  <p className="text-xs text-center text-muted-foreground pt-2 border-t border-border">
                    By continuing, you agree to 0utmail's{' '}
                    <a href="#" className="underline hover:text-foreground">Terms of Service</a>
                    {' '}and{' '}
                    <a href="#" className="underline hover:text-foreground">Privacy Policy</a>.
                  </p>
                </CardContent>
              </Card>

            </div>
          </div>
        </div>
      </div>
    </>
  );
}
