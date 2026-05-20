import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { Toaster } from 'sonner';

// Import Auth setup
import { AuthProvider, useAuth } from './contexts/AuthContext';

// Pages
import Sidebar from './components/Sidebar';
import Home from './pages/Home';
import Workflows from './pages/Workflows';
import Editor from './pages/Editor';
import NewWorkflow from './pages/NewWorkflow';
import Login from './pages/Login';
import Onboarding from './pages/Onboarding';
import Audience from './pages/Audience';
import AudienceView from './pages/AudienceView';
import Agent from './pages/Agent';
import Settings from './pages/Settings';
import ApiKeys from './pages/ApiKeys';
import SendEmail from './pages/SendEmail';
import LandingTest from './pages/LandingTest';
import Newsletter from './pages/Newsletter';
import PublicNewsletter from './pages/PublicNewsletter';
import Unsubscribe from './pages/Unsubscribe';
import NewsletterDetail from './pages/NewsletterDetail';
import NewsletterSend from './pages/NewsletterSend';
import Admin from './pages/Admin';
import { isAdminEmail } from './lib/admin';
// ---- Helpers & Layouts ----
const PlaceholderPage = ({ title }) => (
  <div className="flex-1 p-8 text-[#F2EDED] flex items-center justify-center h-screen">
    <div className="text-center">
      <h1 className="text-2xl font-bold mb-2">{title}</h1>
      <p className="text-[#B7B1B1]">This page is under construction.</p>
    </div>
  </div>
);

const DotPattern = () => (
  <div className="fixed inset-0 z-[-1] h-full w-full bg-[#131010] pointer-events-none">
    <div className="absolute h-full w-full bg-[radial-gradient(#B7B1B1_1px,transparent_1px)] [background-size:20px_20px] [mask-image:radial-gradient(ellipse_50%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-20"></div>
  </div>
);

// Protects routes from unauthenticated users AND incomplete profiles
const ProtectedRoute = ({ children }) => {
  const { currentUser, userData } = useAuth();

  // 1. Not logged in -> go to login
  if (!currentUser) return <Navigate to="/login" replace />;

  // 2. Logged in, but hasn't generated API key -> go to onboarding
  if (currentUser && !userData) return <Navigate to="/onboarding" replace />;

  // 3. Fully authenticated and onboarded -> show requested page
  return children;
};

// Layout with Sidebar - flex wrapper ensures main expands full width; sidebar is fixed overlay on mobile, in-flow on desktop
const SidebarLayout = ({ mobileMenuOpen, setMobileMenuOpen }) => (
  <div className="flex w-full flex-1 min-w-0 min-h-screen">
    <Sidebar mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />
    <main className="flex-1 flex flex-col min-w-0 w-full overflow-auto">
      <Outlet />
    </main>
  </div>
);

// Layout without Sidebar
const FullScreenLayout = () => (
  <div className="flex-1 flex flex-col min-w-0">
    <Outlet />
  </div>
);

const AdminRoute = ({ children }) => {
  const { currentUser } = useAuth();

  if (!currentUser) return <Navigate to="/login" replace />;
  if (!isAdminEmail(currentUser.email)) return <Navigate to="/" replace />;

  return children;
};


// ---- Main App Component ----
function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <AuthProvider>
      <Router>
        <div className="flex min-h-screen w-full bg-[#131010] font-sans text-[#F2EDED]">
          <Toaster richColors position="top-right" closeButton />
          <DotPattern />
          <div className="flex flex-1 min-w-0 flex-col">
            <Routes>
              {/* PUBLIC ROUTES */}
              <Route path="/login" element={<Login />} />
              <Route path="/test123" element={<LandingTest />} />
              <Route path="/n/:slug" element={<PublicNewsletter />} />
              <Route path="/unsubscribe/:workspaceId/:newsletterId/:subscriberId/:token" element={<Unsubscribe />} />

              {/* ONBOARDING ROUTE (Requires login, but no userData yet) */}
              <Route path="/onboarding" element={
                <OnboardingRouteWrapper>
                  <Onboarding />
                </OnboardingRouteWrapper>
              } />

              {/* PROTECTED ROUTES WITH SIDEBAR */}
              <Route element={
                <ProtectedRoute>
                  <SidebarLayout mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />
                </ProtectedRoute>
              }>

                <Route path="/" element={<Home onMenuClick={() => setMobileMenuOpen(true)} />} />
                <Route path="/send" element={<SendEmail onMenuClick={() => setMobileMenuOpen(true)} />} />
                <Route path="/workflows" element={<Workflows onMenuClick={() => setMobileMenuOpen(true)} />} />
                <Route path="/broadcasts" element={<PlaceholderPage title="Broadcasts" />} />
                <Route path="/broadcasts" element={<PlaceholderPage title="Broadcasts" />} />
                <Route path="/audiences" element={<Audience onMenuClick={() => setMobileMenuOpen(true)} />} />
                <Route path="/audience/view/:id" element={<AudienceView onMenuClick={() => setMobileMenuOpen(true)} />} />
                <Route path="/agent" element={<Agent onMenuClick={() => setMobileMenuOpen(true)} />} />
                <Route path="/metrics" element={<PlaceholderPage title="Metrics" />} />
                <Route path="/domains" element={<PlaceholderPage title="Domains" />} />
                <Route path="/logs" element={<PlaceholderPage title="Logs" />} />
                <Route path="/api-keys" element={<ApiKeys onMenuClick={() => setMobileMenuOpen(true)} />} />
                <Route path="/webhooks" element={<PlaceholderPage title="Webhooks" />} />
                <Route path="/settings" element={<Settings onMenuClick={() => setMobileMenuOpen(true)} />} />
                 <Route path="/newsletter" element={<Newsletter onMenuClick={() => setMobileMenuOpen(true)} />} />
                <Route path="/newsletter/new" element={<NewsletterSend onMenuClick={() => setMobileMenuOpen(true)} />} />
                <Route path="/newsletter/:id" element={<NewsletterDetail onMenuClick={() => setMobileMenuOpen(true)} />} />
                <Route
                  path="/admin"
                  element={
                    <AdminRoute>
                      <Admin onMenuClick={() => setMobileMenuOpen(true)} />
                    </AdminRoute>
                  }
                />
              </Route>

              {/* PROTECTED ROUTES WITHOUT SIDEBAR */}
              <Route element={
                <ProtectedRoute>
                  <FullScreenLayout />
                </ProtectedRoute>
              }>
                <Route path="/editor/new" element={<NewWorkflow />} />
                <Route path="/editor/:projectId" element={<Editor />} />
              </Route>

              {/* Catch all */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </div>
      </Router>
    </AuthProvider>
  );
}

// Helper to ensure fully logged-in users don't see the onboarding page again
function OnboardingRouteWrapper({ children }) {
  const { currentUser, userData } = useAuth();

  if (!currentUser) return <Navigate to="/login" replace />;
  if (userData) return <Navigate to="/" replace />; // Already onboarded

  return children;
}

export default App;
