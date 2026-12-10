import { Users } from "lucide-react";
import { useChatStore } from "../../store/useChatStore";

/** Loading skeleton placeholder shown while the contacts sidebar loads. */
const SidebarSkeleton = () => {
  const selectedUser = useChatStore((s) => s.selectedUser);
  // Create 8 skeleton items
  const skeletonContacts = Array(8).fill(null);

  return (
    <aside
      role="status"
      aria-busy="true"
      aria-label="Loading contacts"
      className={`${
        selectedUser ? "hidden md:flex" : "flex"
      } h-full min-h-0 w-full md:w-64 lg:w-72 xl:w-80 border-r border-base-300 flex-col transition-all duration-200 shrink-0`}
    >
      {/* Header */}
      <div className="border-b border-base-300 w-full p-3.5 sm:p-4 space-y-3 shrink-0">
        <div className="flex items-center gap-2">
          <Users className="size-5 sm:size-6" />
          <span className="font-medium">Contacts</span>
        </div>
        <div className="skeleton h-9 w-full rounded-lg" />
      </div>

      {/* Skeleton Contacts */}
      <div className="flex-1 min-h-0 overflow-y-auto w-full py-2">
        {skeletonContacts.map((_, idx) => (
          <div key={idx} className="w-full px-3 py-2.5 min-h-[60px] flex items-center gap-3">
            {/* Avatar skeleton */}
            <div className="relative shrink-0">
              <div className="skeleton size-11 sm:size-12 rounded-full" />
            </div>

            {/* User info skeleton */}
            <div className="text-left min-w-0 flex-1">
              <div className="skeleton h-4 w-32 max-w-full mb-2" />
              <div className="skeleton h-3 w-16" />
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
};

export default SidebarSkeleton;
