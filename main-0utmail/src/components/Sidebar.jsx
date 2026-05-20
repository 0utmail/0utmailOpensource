import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { isAdminEmail } from '../lib/admin';
import {
  Mail, Send, Workflow, Users,
  Key, Settings, FileText, ChevronDown,
  X, LogOut, Code, Bot, Rss
} from 'lucide-react';

// Dot pattern background (Vercel-style)
const DotPattern = () => (
  <div
    className="pointer-events-none absolute inset-0 z-0 opacity-[0.35]"
    style={{
      backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.2) 1px, transparent 0)`,
      backgroundSize: '20px 20px',
    }}
  />
);

const SidebarItem = ({ icon: Icon, label, to, onClick }) => {
  const location = useLocation();
  const isActive = location.pathname === to || (to !== '/' && location.pathname.startsWith(to));

  return (
    <li>
      <Link
        to={to}
        onClick={onClick}
        className={`flex min-h-[44px] items-center gap-2 rounded-md px-3 py-2.5 text-sm transition-colors mb-0.5 -mx-1 active:bg-muted/80 touch-manipulation ${isActive
          ? 'bg-muted text-foreground font-medium'
          : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
          }`}
      >
        <Icon size={18} strokeWidth={2} className={isActive ? 'text-foreground shrink-0' : 'text-muted-foreground shrink-0'} />
        {label}
      </Link>
    </li>
  );
};

const SidebarGroupLabel = ({ label }) => (
  <div className="px-3 mt-5 mb-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
    {label}
  </div>
);

export default function Sidebar({ mobileMenuOpen, setMobileMenuOpen }) {
  const { userData, currentUser, logout } = useAuth();

  const showAdmin = isAdminEmail(currentUser?.email);

  // Lock body scroll when sidebar is open on mobile
  useEffect(() => {
    if (mobileMenuOpen && window.matchMedia('(max-width: 767px)').matches) {
      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';
    } else {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    };
  }, [mobileMenuOpen]);

  const handleLogout = async () => {
    if (window.confirm("Are you sure you want to log out?")) {
      try {
        await logout();
      } catch (error) {
        console.error("Logout failed:", error);
      }
    }
  };

  const closeMobileMenu = () => {
    if (setMobileMenuOpen) setMobileMenuOpen(false);
  };

  const SidebarContent = () => (
    <ul className="flex flex-col">
      <SidebarGroupLabel label="Platform" />
      <SidebarItem icon={Mail} label="Emails" to="/" onClick={closeMobileMenu} />
      <SidebarItem icon={Send} label="Send email" to="/send" onClick={closeMobileMenu} />
      <SidebarItem icon={Workflow} label="Workflow" to="/workflows" onClick={closeMobileMenu} />
      <SidebarItem icon={Rss} label="Newsletter" to="/newsletter" onClick={closeMobileMenu} />
      <SidebarItem icon={Users} label="Audience Groups" to="/audiences" onClick={closeMobileMenu} />
      <SidebarItem icon={Bot} label="AI Agent" to="/agent" onClick={closeMobileMenu} />

      <SidebarGroupLabel label="Developers" />
      <SidebarItem icon={Key} label="API Keys" to="/api-keys" onClick={closeMobileMenu} />

      <SidebarGroupLabel label="Account" />
      <SidebarItem icon={Settings} label="Settings" to="/settings" onClick={closeMobileMenu} />
      {showAdmin && (
        <SidebarItem icon={Code} label="Admin" to="/admin" onClick={closeMobileMenu} />
      )}
    </ul>
  );

  return (
    <>
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden transition-opacity duration-300"
          onClick={closeMobileMenu}
          aria-hidden="true"
        />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50 w-[min(280px,85vw)] max-w-[280px] transform border-r border-border bg-background px-4 py-4 transition-transform duration-300 ease-in-out
          pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]
          md:static md:transform-none md:w-[250px] md:max-w-none md:pb-4 md:pt-4 md:shrink-0
          md:flex md:flex-col md:justify-between md:overflow-hidden md:h-screen md:sticky md:top-0 md:self-start
          ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
        role="navigation"
        aria-label="Main navigation"
      >
        <DotPattern />
        <div className="relative z-10 flex flex-col h-full">
          <div className="md:hidden flex justify-end mb-2 -mr-1">
            <button
              onClick={closeMobileMenu}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground active:bg-accent transition-colors touch-manipulation"
              aria-label="Close menu"
            >
              <X size={20} strokeWidth={2} />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 mb-8 md:mt-2">
            <button
              type="button"
              className="font-medium inline-flex items-center border border-border select-none cursor-pointer transition-colors text-foreground hover:bg-accent rounded-lg sm:text-sm px-3 gap-2 w-full h-10 group"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted/80 border border-border">
                <Code size={13} className="text-foreground" strokeWidth={2} />
              </div>
              <div className="text-left flex gap-2 items-center min-w-0 flex-1">
                <span className="truncate tracking-tight text-sm font-medium group-hover:text-foreground transition-colors">
                  {userData?.owner ? `${userData.owner}_ws` : 'Loading...'}
                </span>
              </div>
              <ChevronDown size={14} className="text-muted-foreground shrink-0" strokeWidth={2} />
            </button>
          </div>

          <nav className="flex-1 overflow-hidden min-h-0 flex flex-col">
            <SidebarContent />
          </nav>

          <div className="mt-auto pt-4 border-t border-border shrink-0">
            <button
              onClick={handleLogout}
              type="button"
              className="group w-full font-medium inline-flex items-center border border-transparent select-none cursor-pointer transition-colors text-muted-foreground hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 min-h-[48px] rounded-lg gap-3 px-3 py-3 active:bg-red-500/20 touch-manipulation"
            >
              {userData?.photoURL ? (
                <img
                  src={userData.photoURL}
                  alt="User"
                  className="relative shrink-0 w-8 h-8 object-cover rounded-md border border-border"
                  onError={(e) => {
                    e.target.src = `https://ui-avatars.com/api/?name=${userData?.owner || 'User'}&background=27272a&color=ffffff`;
                  }}
                />
              ) : (
                <div className="relative shrink-0 w-8 h-8 rounded-md border border-border bg-muted animate-pulse" />
              )}

              <div className="flex flex-col items-start overflow-hidden min-w-0 flex-1">
                <span className="truncate text-xs font-medium text-foreground group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors w-full text-left">
                  {userData?.owner || userData?.email?.split('@')[0] || 'Loading...'}
                </span>
                <span className="truncate text-[10px] text-muted-foreground group-hover:text-red-500/80 transition-colors uppercase font-medium tracking-wider">
                  Sign out
                </span>
              </div>
              <LogOut size={14} className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity shrink-0 text-red-500" strokeWidth={2} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
