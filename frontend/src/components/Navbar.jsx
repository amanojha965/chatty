import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import { LogOut, Menu, MessageSquare, Settings, User, X } from "lucide-react";
import { useShallow } from "zustand/react/shallow";

/** Sticky top navigation bar with desktop actions and an accessible mobile slide-in drawer. */
const Navbar = () => {
  const { pathname } = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const closeButtonRef = useRef(null);

  const { logout, authUser, isLoggingOut } = useAuthStore(
    useShallow((s) => ({
      logout: s.logout,
      authUser: s.authUser,
      isLoggingOut: s.isLoggingOut,
    }))
  );

  // Close drawer automatically whenever route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  // Lock background scroll, bind Escape key, and manage focus while mobile drawer is open
  useEffect(() => {
    if (!isMobileMenuOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => closeButtonRef.current?.focus());

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsMobileMenuOpen(false);
        requestAnimationFrame(() => menuButtonRef.current?.focus());
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileMenuOpen]);

  const closeMenu = () => {
    setIsMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    closeMenu();
    await logout();
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full shrink-0 bg-base-100/90 border-b border-base-300 backdrop-blur-lg pt-[env(safe-area-inset-top)]">
        <div className="container mx-auto px-3 sm:px-4 h-16">
          <div className="flex items-center justify-between h-full gap-2 min-w-0">
            <div className="flex items-center gap-4 min-w-0 shrink-0">
              <Link
                to="/"
                aria-label="Chatty home"
                className="flex items-center gap-2.5 hover:opacity-80 transition-opacity min-h-11 pr-1"
              >
                <div className="size-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <MessageSquare className="w-5 h-5 text-primary" />
                </div>
                <span className="text-lg font-bold tracking-tight">Chatty</span>
              </Link>
            </div>

            {/* Desktop navigation */}
            <nav aria-label="Primary navigation" className="hidden sm:flex items-center gap-2 shrink-0">
              {authUser && (
                <Link
                  to="/"
                  aria-label="Chats"
                  aria-current={pathname === "/" ? "page" : undefined}
                  title="Chats"
                  className={`btn btn-sm h-10 min-h-0 gap-2 transition-colors ${
                    pathname === "/" ? "btn-primary" : "btn-ghost"
                  }`}
                >
                  <MessageSquare className="size-4" />
                  <span>Chats</span>
                </Link>
              )}

              <Link
                to="/settings"
                aria-label="Settings"
                aria-current={pathname === "/settings" ? "page" : undefined}
                title="Settings"
                className={`btn btn-sm h-10 min-h-0 gap-2 transition-colors ${
                  pathname === "/settings" ? "btn-primary" : "btn-ghost"
                }`}
              >
                <Settings className="size-4" />
                <span>Settings</span>
              </Link>

              {authUser && (
                <>
                  <Link
                    to="/profile"
                    aria-label="Profile"
                    aria-current={pathname === "/profile" ? "page" : undefined}
                    title="Profile"
                    className={`btn btn-sm h-10 min-h-0 gap-2 transition-colors ${
                      pathname === "/profile" ? "btn-primary" : "btn-ghost"
                    }`}
                  >
                    <User className="size-4" />
                    <span>Profile</span>
                  </Link>

                  <button
                    type="button"
                    aria-label="Logout"
                    title="Logout"
                    className="btn btn-sm h-10 min-h-0 btn-ghost gap-2"
                    disabled={isLoggingOut}
                    onClick={logout}
                  >
                    <LogOut className="size-4" />
                    <span>Logout</span>
                  </button>
                </>
              )}
            </nav>

            {/* Mobile hamburger menu trigger */}
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-label={isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              className="sm:hidden btn btn-ghost btn-square size-11 min-h-11 min-w-11 shrink-0"
            >
              {isMobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile slide-in navigation drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 sm:hidden flex justify-end">
          <div
            aria-hidden="true"
            onClick={closeMenu}
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px] animate-backdrop-in"
          />

          <aside
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="relative z-10 w-72 max-w-[85vw] h-full bg-base-100 border-l border-base-300 shadow-2xl flex flex-col animate-drawer-in pb-[env(safe-area-inset-bottom)]"
          >
            <div className="h-16 px-4 border-b border-base-300 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <MessageSquare className="size-4 text-primary" />
                </div>
                <span className="font-bold text-base">Menu</span>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => {
                  closeMenu();
                  requestAnimationFrame(() => menuButtonRef.current?.focus());
                }}
                aria-label="Close navigation menu"
                className="btn btn-ghost btn-square size-11 min-h-11 min-w-11"
              >
                <X className="size-5" />
              </button>
            </div>

            {authUser && (
              <div className="px-4 py-3 border-b border-base-300 bg-base-200/50 flex items-center gap-3">
                <img
                  src={authUser.profilePic || "/avatar.png"}
                  alt={authUser.fullName || "User"}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/avatar.png";
                  }}
                  className="size-10 rounded-full object-cover border border-base-300 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-sm truncate">{authUser.fullName}</p>
                  <p className="text-xs text-base-content/60 truncate">{authUser.email}</p>
                </div>
              </div>
            )}

            <nav aria-label="Mobile navigation links" className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {authUser ? (
                <>
                  <Link
                    to="/"
                    onClick={closeMenu}
                    aria-current={pathname === "/" ? "page" : undefined}
                    className={`flex items-center gap-3 px-3 rounded-lg min-h-11 text-sm font-medium transition-colors ${
                      pathname === "/"
                        ? "bg-primary text-primary-content"
                        : "hover:bg-base-200 text-base-content"
                    }`}
                  >
                    <MessageSquare className="size-4 shrink-0" />
                    <span>Chats</span>
                  </Link>

                  <Link
                    to="/profile"
                    onClick={closeMenu}
                    aria-current={pathname === "/profile" ? "page" : undefined}
                    className={`flex items-center gap-3 px-3 rounded-lg min-h-11 text-sm font-medium transition-colors ${
                      pathname === "/profile"
                        ? "bg-primary text-primary-content"
                        : "hover:bg-base-200 text-base-content"
                    }`}
                  >
                    <User className="size-4 shrink-0" />
                    <span>Profile</span>
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={closeMenu}
                    aria-current={pathname === "/login" ? "page" : undefined}
                    className={`flex items-center gap-3 px-3 rounded-lg min-h-11 text-sm font-medium transition-colors ${
                      pathname === "/login"
                        ? "bg-primary text-primary-content"
                        : "hover:bg-base-200 text-base-content"
                    }`}
                  >
                    <User className="size-4 shrink-0" />
                    <span>Sign in</span>
                  </Link>

                  <Link
                    to="/signup"
                    onClick={closeMenu}
                    aria-current={pathname === "/signup" ? "page" : undefined}
                    className={`flex items-center gap-3 px-3 rounded-lg min-h-11 text-sm font-medium transition-colors ${
                      pathname === "/signup"
                        ? "bg-primary text-primary-content"
                        : "hover:bg-base-200 text-base-content"
                    }`}
                  >
                    <MessageSquare className="size-4 shrink-0" />
                    <span>Create account</span>
                  </Link>
                </>
              )}

              <Link
                to="/settings"
                onClick={closeMenu}
                aria-current={pathname === "/settings" ? "page" : undefined}
                className={`flex items-center gap-3 px-3 rounded-lg min-h-11 text-sm font-medium transition-colors ${
                  pathname === "/settings"
                    ? "bg-primary text-primary-content"
                    : "hover:bg-base-200 text-base-content"
                }`}
              >
                <Settings className="size-4 shrink-0" />
                <span>Settings</span>
              </Link>
            </nav>

            {authUser && (
              <div className="p-3 border-t border-base-300 shrink-0">
                <button
                  type="button"
                  disabled={isLoggingOut}
                  onClick={handleLogout}
                  className="btn btn-outline btn-error w-full min-h-11 gap-2 justify-center"
                >
                  <LogOut className="size-4" />
                  <span>{isLoggingOut ? "Logging out..." : "Logout"}</span>
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
};
export default Navbar;
