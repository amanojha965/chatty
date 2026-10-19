import { Link, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import { LogOut, MessageSquare, Settings, User } from "lucide-react";
import { useShallow } from "zustand/react/shallow";

/** Fixed top navigation bar with route highlights and authenticated account actions. */
const Navbar = () => {
  const { pathname } = useLocation();
  const { logout, authUser, isLoggingOut } = useAuthStore(
    useShallow((s) => ({
      logout: s.logout,
      authUser: s.authUser,
      isLoggingOut: s.isLoggingOut,
    }))
  );

  return (
    <header
      className="bg-base-100/80 border-b border-base-300 fixed w-full top-0 z-40 
      backdrop-blur-lg"
    >
      <div className="container mx-auto px-4 h-16">
        <div className="flex items-center justify-between h-full gap-2">
          <div className="flex items-center gap-8 shrink-0">
            <Link to="/" className="flex items-center gap-2.5 hover:opacity-80 transition-all">
              <div className="size-9 rounded-lg bg-primary/10 flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-primary" />
              </div>
              <h1 className="text-lg font-bold">Chatty</h1>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/settings"
              aria-label="Settings"
              title="Settings"
              className={`btn btn-sm gap-2 transition-colors ${
                pathname === "/settings" ? "btn-primary" : ""
              }`}
            >
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Settings</span>
            </Link>

            {authUser && (
              <>
                <Link
                  to="/profile"
                  aria-label="Profile"
                  title="Profile"
                  className={`btn btn-sm gap-2 transition-colors ${
                    pathname === "/profile" ? "btn-primary" : ""
                  }`}
                >
                  <User className="size-4" />
                  <span className="hidden sm:inline">Profile</span>
                </Link>

                <button
                  type="button"
                  aria-label="Logout"
                  title="Logout"
                  className="btn btn-sm btn-ghost gap-2"
                  disabled={isLoggingOut}
                  onClick={logout}
                >
                  <LogOut className="size-4" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
export default Navbar;
