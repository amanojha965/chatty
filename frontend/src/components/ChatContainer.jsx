import { useChatStore } from "../store/useChatStore";
import { useEffect, useMemo, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";

import ChatHeader from "./ChatHeader";
import MessageInput from "./MessageInput";
import MessageSkeleton from "./skeletons/MessageSkeleton";
import { useAuthStore } from "../store/useAuthStore";
import {
  formatFullTimestamp,
  formatMessageDateLabel,
  formatMessageTime,
  getDateKey,
} from "../lib/utils";
import {
  ArrowDown,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  RefreshCw,
  Search,
  X,
} from "lucide-react";

/** Splits message text around a case-insensitive search query and highlights matches. */
const renderHighlightedText = (text, query) => {
  const trimmed = query.trim();
  if (!trimmed) return text;
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escaped})`, "gi");
  const parts = text.split(regex);
  const lowerQuery = trimmed.toLowerCase();

  return parts.map((part, idx) =>
    part.toLowerCase() === lowerQuery ? (
      <mark key={idx} className="bg-warning/50 text-base-content rounded px-0.5">
        {part}
      </mark>
    ) : (
      part
    )
  );
};

/** Active conversation pane with realtime message stream, search bar, date separators, and media preview. */
const ChatContainer = () => {
  const {
    messages,
    getMessages,
    isMessagesLoading,
    messagesError,
    selectedUser,
    typingUsers,
    subscribeToMessages,
    unsubscribeFromMessages,
  } = useChatStore(
    useShallow((s) => ({
      messages: s.messages,
      getMessages: s.getMessages,
      isMessagesLoading: s.isMessagesLoading,
      messagesError: s.messagesError,
      selectedUser: s.selectedUser,
      typingUsers: s.typingUsers,
      subscribeToMessages: s.subscribeToMessages,
      unsubscribeFromMessages: s.unsubscribeFromMessages,
    }))
  );
  const { authUser, socket } = useAuthStore(
    useShallow((s) => ({ authUser: s.authUser, socket: s.socket }))
  );
  const messagesContainerRef = useRef(null);
  const messageEndRef = useRef(null);
  const messageItemRefs = useRef(new Map());
  const searchInputRef = useRef(null);
  const closePreviewBtnRef = useRef(null);
  const lastFocusBeforeModalRef = useRef(null);
  const shouldAutoScrollRef = useRef(true);
  const prevLastMessageIdRef = useRef(null);
  const [previewImageUrl, setPreviewImageUrl] = useState(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeMatchIndex, setActiveMatchIndex] = useState(0);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);

  const isSelectedUserTyping = selectedUser ? typingUsers.includes(selectedUser._id) : false;

  const matchingMessageIds = useMemo(() => {
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) return [];
    return messages
      .filter((msg) => typeof msg.text === "string" && msg.text.toLowerCase().includes(trimmed))
      .map((msg) => msg._id);
  }, [messages, searchQuery]);

  const activeMatchedMessageId =
    matchingMessageIds.length > 0
      ? matchingMessageIds[activeMatchIndex % matchingMessageIds.length]
      : null;

  useEffect(() => {
    setIsSearchOpen(false);
    setSearchQuery("");
    setActiveMatchIndex(0);
    setShowScrollToBottom(false);
    shouldAutoScrollRef.current = true;
    prevLastMessageIdRef.current = null;
  }, [selectedUser?._id]);

  useEffect(() => {
    if (isSearchOpen) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [isSearchOpen]);

  useEffect(() => {
    if (!activeMatchedMessageId) return;
    const targetEl = messageItemRefs.current.get(activeMatchedMessageId);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [activeMatchedMessageId, activeMatchIndex]);

  useEffect(() => {
    if (!selectedUser?._id) return;
    getMessages(selectedUser._id);
  }, [selectedUser?._id, getMessages]);

  useEffect(() => {
    if (!selectedUser?._id) return;
    subscribeToMessages();

    return () => unsubscribeFromMessages();
  }, [selectedUser?._id, socket, subscribeToMessages, unsubscribeFromMessages]);

  useEffect(() => {
    if (searchQuery.trim() || !messageEndRef.current) return;
    const lastMessage = messages[messages.length - 1];
    const lastMessageId = lastMessage?._id || null;
    const hasNewMessage = Boolean(lastMessageId && lastMessageId !== prevLastMessageIdRef.current);
    prevLastMessageIdRef.current = lastMessageId;
    const isOwnNewMessage = hasNewMessage && lastMessage.senderId === authUser?._id;
    if (shouldAutoScrollRef.current || isOwnNewMessage) {
      messageEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isSelectedUserTyping, searchQuery, authUser?._id]);

  useEffect(() => {
    if (!previewImageUrl) return;
    lastFocusBeforeModalRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => closePreviewBtnRef.current?.focus());

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setPreviewImageUrl(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      if (lastFocusBeforeModalRef.current instanceof HTMLElement) {
        lastFocusBeforeModalRef.current.focus();
      }
    };
  }, [previewImageUrl]);

  const toggleSearch = () => {
    setIsSearchOpen((prev) => {
      const next = !prev;
      if (!next) {
        setSearchQuery("");
        setActiveMatchIndex(0);
      }
      return next;
    });
  };

  const handleMessagesScroll = () => {
    const el = messagesContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const isNearBottom = distanceFromBottom <= 160;
    shouldAutoScrollRef.current = isNearBottom;
    setShowScrollToBottom(!isNearBottom);
  };

  const scrollToLatest = () => {
    shouldAutoScrollRef.current = true;
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleCycleMatch = (direction) => {
    if (matchingMessageIds.length === 0) return;
    setActiveMatchIndex((prev) => {
      const len = matchingMessageIds.length;
      return (prev + direction + len) % len;
    });
  };

  if (!selectedUser) return null;

  if (isMessagesLoading) {
    return (
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        <ChatHeader isSearchOpen={isSearchOpen} onToggleSearch={toggleSearch} />
        <MessageSkeleton />
        <MessageInput />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
      <ChatHeader isSearchOpen={isSearchOpen} onToggleSearch={toggleSearch} />

      {isSearchOpen && (
        <div className="px-2.5 sm:px-3 py-2 border-b border-base-300 bg-base-200/70 flex items-center gap-1.5 sm:gap-2 shrink-0 min-w-0">
          <Search className="size-4 text-base-content/50 shrink-0" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setActiveMatchIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                toggleSearch();
              } else if (e.key === "Enter") {
                e.preventDefault();
                handleCycleMatch(e.shiftKey ? -1 : 1);
              }
            }}
            placeholder="Search messages in this chat..."
            aria-label="Search messages in conversation"
            className="input input-bordered input-sm flex-1 min-w-0"
          />
          {searchQuery.trim() && (
            <span className="text-xs text-base-content/70 whitespace-nowrap">
              {matchingMessageIds.length > 0
                ? `${(activeMatchIndex % matchingMessageIds.length) + 1}/${matchingMessageIds.length}`
                : "0/0"}
            </span>
          )}
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => handleCycleMatch(-1)}
              disabled={matchingMessageIds.length === 0}
              aria-label="Previous match"
              title="Previous match (Shift+Enter)"
              className="btn btn-ghost btn-square size-9 sm:size-7 min-h-9 min-w-9 sm:min-h-7 sm:min-w-7"
            >
              <ChevronUp className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => handleCycleMatch(1)}
              disabled={matchingMessageIds.length === 0}
              aria-label="Next match"
              title="Next match (Enter)"
              className="btn btn-ghost btn-square size-9 sm:size-7 min-h-9 min-w-9 sm:min-h-7 sm:min-w-7"
            >
              <ChevronDown className="size-4" />
            </button>
            <button
              type="button"
              onClick={toggleSearch}
              aria-label="Close message search"
              title="Close search (Escape)"
              className="btn btn-ghost btn-square size-9 sm:size-7 min-h-9 min-w-9 sm:min-h-7 sm:min-w-7"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}

      <div className="relative flex-1 min-h-0 flex flex-col">
      <div
        ref={messagesContainerRef}
        onScroll={handleMessagesScroll}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 space-y-3 sm:space-y-4"
      >
        {messagesError ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
            <p className="text-sm text-error">{messagesError}</p>
            <button
              type="button"
              onClick={() => getMessages(selectedUser._id)}
              className="btn btn-sm btn-outline gap-2"
            >
              <RefreshCw className="size-4" />
              Retry
            </button>
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3 text-base-content/60">
            <div className="size-12 rounded-2xl bg-primary/10 flex items-center justify-center">
              <MessageSquare className="size-6 text-primary" />
            </div>
            <div>
              <p className="font-medium text-base-content">No messages yet</p>
              <p className="text-sm mt-1">
                Start a conversation with {selectedUser.fullName} by sending a message below.
              </p>
            </div>
          </div>
        ) : (
          messages.map((message, index) => {
            const isOwnMessage = message.senderId === authUser?._id;
            const isActiveMatch = activeMatchedMessageId === message._id;
            const currentDateKey = getDateKey(message.createdAt);
            const prevDateKey = index > 0 ? getDateKey(messages[index - 1].createdAt) : "";
            const showDateDivider = currentDateKey && currentDateKey !== prevDateKey;
            return (
              <div key={message._id}>
                {showDateDivider && (
                  <div className="flex justify-center my-2">
                    <span className="text-[11px] font-medium px-3 py-1 rounded-full bg-base-200 text-base-content/70">
                      {formatMessageDateLabel(message.createdAt)}
                    </span>
                  </div>
                )}
              <div
                ref={(el) => {
                  if (el) messageItemRefs.current.set(message._id, el);
                  else messageItemRefs.current.delete(message._id);
                }}
                className={`chat ${isOwnMessage ? "chat-end" : "chat-start"}`}
              >
                <div className="chat-image avatar">
                  <div className="size-8 sm:size-10 rounded-full border border-base-300 overflow-hidden">
                    <img
                      src={
                        isOwnMessage
                          ? authUser?.profilePic || "/avatar.png"
                          : selectedUser.profilePic || "/avatar.png"
                      }
                      alt={isOwnMessage ? authUser?.fullName || "You" : selectedUser.fullName}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "/avatar.png";
                      }}
                    />
                  </div>
                </div>
                <div className="chat-header mb-1">
                  <time
                    dateTime={message.createdAt}
                    title={formatFullTimestamp(message.createdAt)}
                    className="text-xs opacity-50 ml-1"
                  >
                    {formatMessageTime(message.createdAt)}
                  </time>
                </div>
                <div
                  className={`chat-bubble min-w-0 max-w-[85%] sm:max-w-[72%] flex flex-col ${
                    isOwnMessage ? "chat-bubble-primary" : ""
                  } ${isActiveMatch ? "ring-2 ring-warning ring-offset-2 ring-offset-base-100" : ""}`}
                >
                  {message.image && (
                    <button
                      type="button"
                      onClick={() => setPreviewImageUrl(message.image)}
                      aria-label="Open full size image preview"
                      className={`block p-0 border-0 bg-transparent text-left cursor-pointer rounded-md overflow-hidden ${
                        message.text ? "mb-2" : ""
                      }`}
                    >
                      <img
                        src={message.image}
                        alt="Attachment"
                        loading="lazy"
                        decoding="async"
                        onLoad={() => {
                          if (!searchQuery.trim() && shouldAutoScrollRef.current) {
                            messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
                          }
                        }}
                        className="w-auto max-w-full sm:max-w-[260px] max-h-64 h-auto object-contain rounded-md hover:opacity-90 transition-opacity"
                      />
                    </button>
                  )}
                  {message.text && (
                    <p className="min-w-0 max-w-full break-words [overflow-wrap:anywhere] whitespace-pre-wrap text-sm sm:text-base leading-relaxed">
                      {renderHighlightedText(message.text, searchQuery)}
                    </p>
                  )}
                </div>
                {isOwnMessage && (
                  <div
                    title={
                      message.seen && message.seenAt
                        ? `Seen ${formatFullTimestamp(message.seenAt)}`
                        : undefined
                    }
                    className="chat-footer opacity-70 mt-0.5 flex items-center gap-1 text-[11px]"
                  >
                    {message.seen ? (
                      <>
                        <CheckCheck className="size-3.5 text-info" />
                        <span>Seen</span>
                      </>
                    ) : (
                      <>
                        <Check className="size-3.5" />
                        <span>Sent</span>
                      </>
                    )}
                  </div>
                )}
              </div>
              </div>
            );
          })
        )}

        {isSelectedUserTyping && !messagesError && (
          <div className="chat chat-start" aria-label={`${selectedUser.fullName} is typing`}>
            <div className="chat-image avatar">
              <div className="size-8 sm:size-10 rounded-full border border-base-300 overflow-hidden">
                <img
                  src={selectedUser.profilePic || "/avatar.png"}
                  alt={selectedUser.fullName}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/avatar.png";
                  }}
                />
              </div>
            </div>
            <div className="chat-bubble py-2 px-3 flex items-center gap-1.5">
              <span className="loading loading-dots loading-sm" />
            </div>
          </div>
        )}

        <div ref={messageEndRef} />
      </div>

      {showScrollToBottom && !messagesError && (
        <button
          type="button"
          onClick={scrollToLatest}
          aria-label="Scroll to latest messages"
          title="Jump to latest messages"
          className="btn btn-circle size-11 sm:size-9 min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 bg-base-200/95 border border-base-300 shadow-md absolute bottom-3 right-3 sm:right-4 z-10"
        >
          <ArrowDown className="size-4" />
        </button>
      )}
      </div>

      <MessageInput />

      {previewImageUrl && (
        <div
          className="fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Image attachment preview"
          onClick={() => setPreviewImageUrl(null)}
        >
          <button
            ref={closePreviewBtnRef}
            type="button"
            aria-label="Close image preview"
            className="btn btn-circle size-11 min-h-11 min-w-11 fixed top-4 right-4 z-10 bg-base-100 text-base-content border-0 shadow-lg"
            onClick={() => setPreviewImageUrl(null)}
          >
            <X className="size-5" />
          </button>
          <img
            src={previewImageUrl}
            alt="Full size attachment"
            className="max-h-[85dvh] max-w-[92vw] w-auto h-auto rounded-lg object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};
export default ChatContainer;
