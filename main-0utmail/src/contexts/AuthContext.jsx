import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from '../firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { ref, get } from 'firebase/database';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userData, setUserData] = useState(null); // Stores DB info (apiKey, etc)
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);

      if (user) {
        // Check if user has an API key mapped to their UID
        const userRef = ref(db, `users/${user.uid}`);
        const snapshot = await get(userRef);

        if (snapshot.exists()) {
          const { apiKey } = snapshot.val();
          // Fetch the actual key data
          const keyRef = ref(db, `${apiKey}`);
          const keySnapshot = await get(keyRef);

          setUserData({
            apiKey,
            ...keySnapshot.val()
          });
        } else {
          setUserData(null); // Needs onboarding
        }
      } else {
        setUserData(null);
      }

      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const logout = () => signOut(auth);

  const value = {
    currentUser,
    userData,
    setUserData, // Allow onboarding to update this instantly
    logout,
  };

  const DotPattern = () => (
    <div
      className="pointer-events-none absolute inset-0 z-0 opacity-[0.45]"
      style={{
        backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.18) 1px, transparent 0)`,
        backgroundSize: '22px 22px',
      }}
    />
  );

  const GlobalLoader = () => (
    <div className="relative flex min-h-screen w-full bg-background text-foreground items-center justify-center overflow-hidden">
      <DotPattern />

      <div className="relative z-10 flex flex-col items-center gap-6">
        {/* Three-bar loader */}
        <div className="relative flex items-end justify-center gap-1.5 h-8">
          <style>{`
            @keyframes outmail-loader-bar {
              0%, 100% { transform: scaleY(0.4); opacity: 0.4; }
              50% { transform: scaleY(1); opacity: 1; }
            }
          `}</style>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-1.5 rounded-full bg-emerald-400/80 shadow-[0_0_15px_rgba(52,211,153,0.6)]"
              style={{
                height: '1.75rem',
                transformOrigin: 'center bottom',
                animation: 'outmail-loader-bar 1.1s ease-in-out infinite',
                animationDelay: `${i * 0.12}s`,
              }}
            />
          ))}
        </div>

        <div className="flex flex-col items-center gap-2">
          <span className="text-sm font-semibold tracking-[0.3em] uppercase text-muted-foreground/80">
            0utmail
          </span>
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground/80 font-mono uppercase tracking-[0.18em]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_rgba(52,211,153,0.6)]" />
            <span>Loading workspace</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <AuthContext.Provider value={value}>
      {loading ? <GlobalLoader /> : children}
    </AuthContext.Provider>
  );
}
