import { useEffect, useRef, useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { Image, Loader2, Send, Smile, X } from "lucide-react";
import toast from "react-hot-toast";
import { useShallow } from "zustand/react/shallow";
import { EMOJI_LIST, IMAGE_ACCEPT_TYPES, MAX_MESSAGE_LENGTH } from "../constants";
import { validateImageFile } from "../lib/utils";

/** Conversation message composer supporting text, image previews, typing events, and emoji insertion. */
const MessageInput = () => {
  const [text, setText] = useState("");
  const [imagePreview, setImagePreview] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const fileInputRef = useRef(null);
  const textInputRef = useRef(null);
  const emojiWrapperRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const lastTypingEmitRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const { sendMessage, isSendingMessage, emitTyping, emitStopTyping, selectedUser } =
    useChatStore(
      useShallow((s) => ({
        sendMessage: s.sendMessage,
        isSendingMessage: s.isSendingMessage,
        emitTyping: s.emitTyping,
        emitStopTyping: s.emitStopTyping,
        selectedUser: s.selectedUser,
      }))
    );

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      emitStopTyping();
    };
  }, [selectedUser?._id, emitStopTyping]);

  useEffect(() => {
    if (!showEmojiPicker) return;
    const handleClickOutside = (e) => {
      if (emojiWrapperRef.current && !emojiWrapperRef.current.contains(e.target)) {
        setShowEmojiPicker(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setShowEmojiPicker(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showEmojiPicker]);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateImageFile(file);
    if (!validation.valid) {
      toast.error(validation.error);
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      if (isMountedRef.current) {
        setImagePreview(reader.result);
        textInputRef.current?.focus();
      }
    };
    reader.onerror = () => {
      if (isMountedRef.current) {
        toast.error("Failed to read selected image");
      }
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    textInputRef.current?.focus();
  };

  const handleTextChange = (e) => {
    const nextValue = e.target.value;
    setText(nextValue);

    if (nextValue.trim()) {
      const now = Date.now();
      if (now - lastTypingEmitRef.current > 1200) {
        emitTyping();
        lastTypingEmitRef.current = now;
      }
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        emitStopTyping();
      }, 2000);
    } else {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      emitStopTyping();
    }
  };

  const handleEmojiSelect = (emoji) => {
    const input = textInputRef.current;
    if (input && typeof input.selectionStart === "number") {
      const start = input.selectionStart;
      const end = input.selectionEnd;
      const updated = text.slice(0, start) + emoji + text.slice(end);
      setText(updated);
      requestAnimationFrame(() => {
        input.focus();
        const cursor = start + emoji.length;
        input.setSelectionRange(cursor, cursor);
      });
    } else {
      setText((prev) => prev + emoji);
    }
    emitTyping();
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      emitStopTyping();
    }, 2000);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if ((!text.trim() && !imagePreview) || isSendingMessage) return;

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    emitStopTyping();
    setShowEmojiPicker(false);

    const sent = await sendMessage({
      text: text.trim(),
      image: imagePreview,
    });

    if (sent) {
      setText("");
      setImagePreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="p-3 sm:p-4 w-full border-t border-base-300 bg-base-100 shrink-0 relative">
      {imagePreview && (
        <div className="mb-3 flex items-center gap-2">
          <div className="relative">
            <img
              src={imagePreview}
              alt="Preview"
              className="w-20 h-20 object-cover rounded-lg border border-base-300"
            />
            <button
              onClick={removeImage}
              aria-label="Remove selected image"
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-base-300
              flex items-center justify-center shadow"
              type="button"
              disabled={isSendingMessage}
            >
              <X className="size-3" />
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSendMessage} className="flex items-center gap-1.5 sm:gap-2">
        <div className="relative" ref={emojiWrapperRef}>
          <button
            type="button"
            aria-label="Toggle emoji picker"
            title="Emoji picker"
            aria-expanded={showEmojiPicker}
            className={`btn btn-circle btn-sm sm:btn-md btn-ghost ${
              showEmojiPicker ? "text-primary bg-base-200" : "text-base-content/60"
            }`}
            onClick={() => setShowEmojiPicker((prev) => !prev)}
            disabled={isSendingMessage}
          >
            <Smile className="size-5" />
          </button>

          {showEmojiPicker && (
            <div
              role="dialog"
              aria-label="Emoji picker"
              className="absolute bottom-full left-0 mb-2 z-30 w-64 sm:w-72 p-2.5 rounded-xl bg-base-200 border border-base-300 shadow-xl"
            >
              <div className="grid grid-cols-8 gap-1">
                {EMOJI_LIST.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={`Insert emoji ${emoji}`}
                    onClick={() => handleEmojiSelect(emoji)}
                    className="btn btn-ghost btn-xs h-8 text-lg p-0 hover:bg-base-300"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex-1 flex items-center gap-1.5 sm:gap-2 min-w-0">
          <input
            ref={textInputRef}
            type="text"
            className="w-full input input-bordered rounded-lg input-sm sm:input-md min-w-0"
            placeholder="Type a message..."
            maxLength={MAX_MESSAGE_LENGTH}
            value={text}
            onChange={handleTextChange}
            onBlur={() => emitStopTyping()}
            disabled={isSendingMessage}
          />
          <input
            type="file"
            accept={IMAGE_ACCEPT_TYPES}
            className="hidden"
            ref={fileInputRef}
            onChange={handleImageChange}
          />

          <button
            type="button"
            aria-label="Attach image"
            title="Attach image"
            className={`btn btn-circle btn-sm sm:btn-md btn-ghost shrink-0 ${
              imagePreview ? "text-emerald-500" : "text-base-content/60"
            }`}
            onClick={() => fileInputRef.current?.click()}
            disabled={isSendingMessage}
          >
            <Image className="size-5" />
          </button>
        </div>
        <button
          type="submit"
          aria-label="Send message"
          title="Send message"
          className="btn btn-primary btn-sm sm:btn-md btn-circle shrink-0"
          disabled={(!text.trim() && !imagePreview) || isSendingMessage}
        >
          {isSendingMessage ? (
            <Loader2 className="size-4 sm:size-5 animate-spin" />
          ) : (
            <Send className="size-4 sm:size-5" />
          )}
        </button>
      </form>
      {text.length >= 4000 && (
        <p
          className={`text-[11px] text-right mt-1 ${
            text.length >= 4800 ? "text-warning font-medium" : "text-base-content/50"
          }`}
        >
          {text.length}/{MAX_MESSAGE_LENGTH}
        </p>
      )}
    </div>
  );
};
export default MessageInput;
