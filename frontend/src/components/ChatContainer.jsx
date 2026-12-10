import { useChatStore } from "../store/useChatStore";
import { useEffect, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";

import ChatHeader from "./ChatHeader";
import MessageInput from "./MessageInput";
import MessageSkeleton from "./skeletons/MessageSkeleton";
import { useAuthStore } from "../store/useAuthStore";
import { formatMessageTime } from "../lib/utils";
import { Check, CheckCheck, MessageSquare, RefreshCw, X } from "lucide-react";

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
  const messageEndRef = useRef(null);
  const [previewImageUrl, setPreviewImageUrl] = useState(null);

  const isSelectedUserTyping = selectedUser ? typingUsers.includes(selectedUser._id) : false;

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
    if (messageEndRef.current) {
      messageEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isSelectedUserTyping]);

  useEffect(() => {
    if (!previewImageUrl) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setPreviewImageUrl(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewImageUrl]);

  if (!selectedUser) return null;

  if (isMessagesLoading) {
    return (
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <ChatHeader />
        <MessageSkeleton />
        <MessageInput />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
      <ChatHeader />

      <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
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
          messages.map((message) => {
            const isOwnMessage = message.senderId === authUser?._id;
            return (
              <div
                key={message._id}
                className={`chat ${isOwnMessage ? "chat-end" : "chat-start"}`}
              >
                <div className="chat-image avatar">
                  <div className="size-9 sm:size-10 rounded-full border border-base-300">
                    <img
                      src={
                        isOwnMessage
                          ? authUser?.profilePic || "/avatar.png"
                          : selectedUser.profilePic || "/avatar.png"
                      }
                      alt={isOwnMessage ? authUser?.fullName || "You" : selectedUser.fullName}
                      onError={(e) => {
                        e.currentTarget.src = "/avatar.png";
                      }}
                    />
                  </div>
                </div>
                <div className="chat-header mb-1">
                  <time className="text-xs opacity-50 ml-1">
                    {formatMessageTime(message.createdAt)}
                  </time>
                </div>
                <div
                  className={`chat-bubble max-w-[85%] sm:max-w-[70%] flex flex-col ${
                    isOwnMessage ? "chat-bubble-primary" : ""
                  }`}
                >
                  {message.image && (
                    <img
                      src={message.image}
                      alt="Attachment"
                      loading="lazy"
                      onClick={() => setPreviewImageUrl(message.image)}
                      onLoad={() => {
                        messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className={`max-w-[200px] sm:max-w-[240px] max-h-64 w-full object-cover rounded-md cursor-pointer hover:opacity-90 transition-opacity ${
                        message.text ? "mb-2" : ""
                      }`}
                    />
                  )}
                  {message.text && (
                    <p className="break-words whitespace-pre-wrap text-sm sm:text-base">
                      {message.text}
                    </p>
                  )}
                </div>
                {isOwnMessage && (
                  <div className="chat-footer opacity-70 mt-0.5 flex items-center gap-1 text-[11px]">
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
            );
          })
        )}

        {isSelectedUserTyping && !messagesError && (
          <div className="chat chat-start">
            <div className="chat-image avatar">
              <div className="size-9 sm:size-10 rounded-full border border-base-300">
                <img
                  src={selectedUser.profilePic || "/avatar.png"}
                  alt={selectedUser.fullName}
                  onError={(e) => {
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

      <MessageInput />

      {previewImageUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Image attachment preview"
          onClick={() => setPreviewImageUrl(null)}
        >
          <button
            type="button"
            aria-label="Close image preview"
            className="btn btn-circle btn-sm absolute top-4 right-4 bg-base-100 text-base-content border-0"
            onClick={() => setPreviewImageUrl(null)}
          >
            <X className="size-4" />
          </button>
          <img
            src={previewImageUrl}
            alt="Full size attachment"
            className="max-h-[85vh] max-w-[92vw] rounded-lg object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
};
export default ChatContainer;
