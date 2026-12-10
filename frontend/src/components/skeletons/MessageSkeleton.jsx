/** Loading skeleton placeholder shown while conversation history is fetching. */
const MessageSkeleton = () => {
  // Create an array of 6 items for skeleton messages
  const skeletonMessages = Array(6).fill(null);

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading messages"
      className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-4"
    >
      {skeletonMessages.map((_, idx) => (
        <div key={idx} className={`chat ${idx % 2 === 0 ? "chat-start" : "chat-end"}`}>
          <div className="chat-image avatar">
            <div className="size-8 sm:size-10 rounded-full">
              <div className="skeleton w-full h-full rounded-full" />
            </div>
          </div>

          <div className="chat-header mb-1">
            <div className="skeleton h-4 w-16" />
          </div>

          <div className="chat-bubble bg-transparent p-0 max-w-[75%]">
            <div className="skeleton h-16 w-36 sm:w-52 max-w-full" />
          </div>
        </div>
      ))}
    </div>
  );
};

export default MessageSkeleton;
