import { useEffect, useMemo, useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { useAuthStore } from "../store/useAuthStore";
import SidebarSkeleton from "./skeletons/SidebarSkeleton";
import { RefreshCw, Search, Users, X } from "lucide-react";
import { useShallow } from "zustand/react/shallow";

/** Responsive contacts sidebar with search filter, online-only toggle, and live presence status. */
const Sidebar = () => {
  const { getUsers, users, selectedUser, setSelectedUser, isUsersLoading, usersError } =
    useChatStore(
      useShallow((s) => ({
        getUsers: s.getUsers,
        users: s.users,
        selectedUser: s.selectedUser,
        setSelectedUser: s.setSelectedUser,
        isUsersLoading: s.isUsersLoading,
        usersError: s.usersError,
      }))
    );

  const onlineUsers = useAuthStore((s) => s.onlineUsers);
  const [showOnlineOnly, setShowOnlineOnly] = useState(false);
  const [contactSearch, setContactSearch] = useState("");

  useEffect(() => {
    getUsers();
  }, [getUsers]);

  const onlineSet = useMemo(() => new Set(onlineUsers), [onlineUsers]);

  const onlineContactsCount = useMemo(
    () => users.filter((user) => onlineSet.has(user._id)).length,
    [users, onlineSet]
  );

  const filteredUsers = useMemo(() => {
    const query = contactSearch.trim().toLowerCase();
    return users.filter((user) => {
      if (showOnlineOnly && !onlineSet.has(user._id)) return false;
      if (query && !user.fullName?.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [users, onlineSet, showOnlineOnly, contactSearch]);

  if (isUsersLoading) return <SidebarSkeleton />;

  return (
    <aside
      aria-label="Contacts list"
      className={`${
        selectedUser ? "hidden md:flex" : "flex"
      } h-full min-h-0 w-full md:w-64 lg:w-72 xl:w-80 border-r border-base-300 flex-col transition-all duration-200 shrink-0`}
    >
      <div className="border-b border-base-300 w-full p-3.5 sm:p-4 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="size-5 sm:size-6" />
            <span className="font-medium">Contacts</span>
          </div>
          {(contactSearch.trim() || showOnlineOnly) && (
            <span className="text-xs text-base-content/60">
              {filteredUsers.length} of {users.length}
            </span>
          )}
        </div>

        <div className="mt-3 relative">
          <Search className="size-4 text-base-content/50 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={contactSearch}
            onChange={(e) => setContactSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && contactSearch) {
                setContactSearch("");
              }
            }}
            placeholder="Search contacts..."
            aria-label="Search contacts"
            className="input input-bordered input-sm h-10 sm:h-9 w-full pl-9 pr-10"
          />
          {contactSearch && (
            <button
              type="button"
              onClick={() => setContactSearch("")}
              aria-label="Clear contact search"
              className="absolute right-1 top-1/2 -translate-y-1/2 size-9 flex items-center justify-center rounded-md text-base-content/50 hover:text-base-content"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-2 min-h-11">
          <label className="cursor-pointer flex items-center gap-2.5 min-h-11 pr-2">
            <input
              type="checkbox"
              checked={showOnlineOnly}
              onChange={(e) => setShowOnlineOnly(e.target.checked)}
              className="checkbox checkbox-sm"
            />
            <span className="text-sm">Show online only</span>
          </label>
          <span className="text-xs text-base-content/60 shrink-0">({onlineContactsCount} online)</span>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain w-full py-2">
        {usersError ? (
          <div className="text-center px-4 py-8 space-y-3">
            <p className="text-sm text-error">{usersError}</p>
            <button type="button" onClick={getUsers} className="btn btn-sm btn-outline gap-2 min-h-10">
              <RefreshCw className="size-4" />
              Retry
            </button>
          </div>
        ) : (
          <>
            {filteredUsers.map((user) => {
              const isOnline = onlineSet.has(user._id);
              return (
              <button
                key={user._id}
                type="button"
                aria-current={selectedUser?._id === user._id ? "true" : undefined}
                onClick={() => setSelectedUser(user)}
                className={`
                  w-full px-3 py-2.5 min-h-[60px] flex items-center gap-3
                  hover:bg-base-300/70 transition-colors
                  ${selectedUser?._id === user._id ? "bg-base-300 ring-1 ring-base-300" : ""}
                `}
              >
                <div className="relative shrink-0">
                  <img
                    src={user.profilePic || "/avatar.png"}
                    alt={user.fullName}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/avatar.png";
                    }}
                    className="size-11 sm:size-12 object-cover rounded-full border border-base-300"
                  />
                  {isOnline && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 right-0 size-3 bg-green-500 
                      rounded-full ring-2 ring-base-100"
                    />
                  )}
                </div>

                <div className="text-left min-w-0 flex-1">
                  <div className="font-medium truncate">{user.fullName}</div>
                  <div className="text-sm text-base-content/60">
                    {isOnline ? "Online" : "Offline"}
                  </div>
                </div>
              </button>
              );
            })}

            {filteredUsers.length === 0 && (
              <div className="text-center text-base-content/60 py-6 px-4 text-sm space-y-2">
                <p>
                  {contactSearch.trim()
                    ? "No matching contacts"
                    : showOnlineOnly
                    ? "No online users"
                    : "No contacts found"}
                </p>
                {(contactSearch.trim() || showOnlineOnly) && (
                  <button
                    type="button"
                    onClick={() => {
                      setContactSearch("");
                      setShowOnlineOnly(false);
                    }}
                    className="link link-primary text-xs"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
};
export default Sidebar;
