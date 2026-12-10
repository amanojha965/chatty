import { ArrowLeft, Search, X } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";
import { useShallow } from "zustand/react/shallow";

/** Active conversation header displaying contact presence, typing indicator, search toggle, and close button. */
const ChatHeader = ({ isSearchOpen = false, onToggleSearch }) => {
  const { selectedUser, setSelectedUser, typingUsers } = useChatStore(
    useShallow((s) => ({
      selectedUser: s.selectedUser,
      setSelectedUser: s.setSelectedUser,
      typingUsers: s.typingUsers,
    }))
  );
  const onlineUsers = useAuthStore((s) => s.onlineUsers);

  if (!selectedUser) return null;

  const isOnline = onlineUsers.includes(selectedUser._id);
  const isTyping = typingUsers.includes(selectedUser._id);

  return (
    <div className="px-2 sm:px-3 py-2 border-b border-base-300 bg-base-100 shrink-0">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          {/* Back button on mobile */}
          <button
            type="button"
            onClick={() => setSelectedUser(null)}
            aria-label="Back to contacts"
            title="Back to contacts"
            className="btn btn-ghost btn-circle size-11 min-h-11 min-w-11 md:hidden shrink-0"
          >
            <ArrowLeft className="size-5" />
          </button>

          {/* Avatar */}
          <div className="avatar shrink-0 relative">
            <div className="size-10 rounded-full border border-base-300 overflow-hidden">
              <img
                src={selectedUser.profilePic || "/avatar.png"}
                alt={selectedUser.fullName}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = "/avatar.png";
                }}
              />
            </div>
            {isOnline && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 right-0 size-2.5 bg-green-500 rounded-full ring-2 ring-base-100"
              />
            )}
          </div>

          {/* User info */}
          <div className="min-w-0 flex-1">
            <h3 className="font-medium truncate">{selectedUser.fullName}</h3>
            <p
              aria-live="polite"
              className={`text-xs sm:text-sm truncate ${isTyping ? "text-primary font-medium" : "text-base-content/70"}`}
            >
              {isTyping ? "Typing..." : isOnline ? "Online" : "Offline"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onToggleSearch && (
            <button
              type="button"
              onClick={onToggleSearch}
              aria-label="Search messages"
              title="Search messages"
              aria-pressed={isSearchOpen}
              className={`btn btn-ghost btn-circle size-11 sm:size-9 min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 ${
                isSearchOpen ? "bg-base-200 text-primary" : ""
              }`}
            >
              <Search className="size-4 sm:size-5" />
            </button>
          )}

          {/* Close button on desktop */}
          <button
            type="button"
            onClick={() => setSelectedUser(null)}
            aria-label="Close chat"
            title="Close chat"
            className="hidden md:inline-flex btn btn-ghost btn-circle size-9 min-h-9 min-w-9 shrink-0"
          >
            <X className="size-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
export default ChatHeader;
