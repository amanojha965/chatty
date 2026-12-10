import Navbar from "./components/Navbar";

import HomePage from "./pages/HomePage";
import SignUpPage from "./pages/SignUpPage";
import LoginPage from "./pages/LoginPage";
import SettingsPage from "./pages/SettingsPage";
import ProfilePage from "./pages/ProfilePage";

import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "./store/useAuthStore";
import { useThemeStore } from "./store/useThemeStore";
import { useEffect, useState } from "react";
import { useShallow } from "zustand/react/shallow";

import { Loader, WifiOff } from "lucide-react";
import { Toaster } from "react-hot-toast";

/** Root application shell handling auth initialization, theme sync, offline banner, and routing. */
const App = () => {
  const { pathname } = useLocation();
  const { authUser, checkAuth, isCheckingAuth } = useAuthStore(
    useShallow((s) => ({
      authUser: s.authUser,
      checkAuth: s.checkAuth,
      isCheckingAuth: s.isCheckingAuth,
    }))
  );
  const { theme } = useThemeStore();
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const isAuthGatePending = isCheckingAuth && !authUser && pathname !== "/settings";

  return (
    <div
      data-theme={theme}
      className="min-h-dvh flex flex-col bg-base-100 text-base-content overflow-x-clip"
    >
      <Navbar />

      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="sticky top-16 z-30 shrink-0 bg-warning text-warning-content px-4 py-1.5 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 shadow-sm"
        >
          <WifiOff className="size-4 shrink-0" />
          <span>You are offline. Messages and updates will resume when connection returns.</span>
        </div>
      )}

      <main className="flex-1 flex flex-col min-h-0 min-w-0">
        {isAuthGatePending ? (
          <div
            role="status"
            aria-label="Checking authentication"
            className="flex-1 flex items-center justify-center p-6"
          >
            <Loader className="size-10 animate-spin text-primary" />
          </div>
        ) : (
          <Routes>
            <Route path="/" element={authUser ? <HomePage /> : <Navigate to="/login" />} />
            <Route path="/signup" element={!authUser ? <SignUpPage /> : <Navigate to="/" />} />
            <Route path="/login" element={!authUser ? <LoginPage /> : <Navigate to="/" />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/profile" element={authUser ? <ProfilePage /> : <Navigate to="/login" />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>

      <Toaster position="top-center" toastOptions={{ duration: 3500 }} />
    </div>
  );
};
export default App;
