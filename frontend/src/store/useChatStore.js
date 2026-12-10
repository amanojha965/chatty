import { create } from "zustand";
import toast from "react-hot-toast";
import { axiosInstance, getApiErrorMessage } from "../lib/axios";
import { useAuthStore } from "./useAuthStore";

const typingTimeouts = new Map();
let activeHandlers = null;

const clearTypingTimeout = (userId) => {
  if (typingTimeouts.has(userId)) {
    clearTimeout(typingTimeouts.get(userId));
    typingTimeouts.delete(userId);
  }
};

/** Zustand store managing contacts, active conversation messages, typing indicators, and seen receipts. */
export const useChatStore = create((set, get) => ({
  messages: [],
  users: [],
  selectedUser: null,
  isUsersLoading: false,
  isMessagesLoading: false,
  isSendingMessage: false,
  usersError: null,
  messagesError: null,
  typingUsers: [],

  /** Clears cached contact and message fetch errors. */
  clearErrors: () => {
    set({ usersError: null, messagesError: null });
  },

  resetChatState: () => {
    typingTimeouts.forEach((timer) => clearTimeout(timer));
    typingTimeouts.clear();
    get().unsubscribeFromMessages();
    set({
      messages: [],
      users: [],
      selectedUser: null,
      isUsersLoading: false,
      isMessagesLoading: false,
      isSendingMessage: false,
      usersError: null,
      messagesError: null,
      typingUsers: [],
    });
  },

  /** Fetches sidebar contacts excluding the current authenticated user. */
  getUsers: async () => {
    set({ isUsersLoading: true, usersError: null });
    try {
      const res = await axiosInstance.get("/messages/users");
      set({ users: res.data, usersError: null });
    } catch (error) {
      const msg = getApiErrorMessage(error, "Failed to load contacts");
      set({ usersError: msg });
      if (error.response?.status !== 401) {
        toast.error(msg);
      }
    } finally {
      set({ isUsersLoading: false });
    }
  },

  /** Loads chronological message history for the specified contact. */
  getMessages: async (userId) => {
    if (!userId) return;
    set({ isMessagesLoading: true, messagesError: null });
    try {
      const res = await axiosInstance.get(`/messages/${userId}`);
      // Guard against race condition if user switched chats while request was in-flight
      if (get().selectedUser?._id !== userId) return;
      set({ messages: res.data, messagesError: null });
    } catch (error) {
      if (get().selectedUser?._id !== userId) return;
      const msg = getApiErrorMessage(error, "Failed to load messages");
      set({ messagesError: msg });
      if (error.response?.status !== 401) {
        toast.error(msg);
      }
    } finally {
      if (get().selectedUser?._id === userId || !get().selectedUser) {
        set({ isMessagesLoading: false });
      }
    }
  },

  sendMessage: async (messageData) => {
    const { selectedUser, isSendingMessage } = get();
    if (!selectedUser?._id || isSendingMessage) return null;

    set({ isSendingMessage: true });
    try {
      const res = await axiosInstance.post(`/messages/send/${selectedUser._id}`, messageData);
      set((state) => {
        if (state.messages.some((m) => m._id === res.data._id)) {
          return state;
        }
        return { messages: [...state.messages, res.data] };
      });
      return res.data;
    } catch (error) {
      if (error.response?.status !== 401) {
        toast.error(getApiErrorMessage(error, "Failed to send message"));
      }
      return null;
    } finally {
      set({ isSendingMessage: false });
    }
  },

  emitTyping: () => {
    const { selectedUser } = get();
    const socket = useAuthStore.getState().socket;
    if (socket?.connected && selectedUser?._id) {
      socket.emit("typing", { receiverId: selectedUser._id });
    }
  },

  emitStopTyping: () => {
    const { selectedUser } = get();
    const socket = useAuthStore.getState().socket;
    if (socket?.connected && selectedUser?._id) {
      socket.emit("stopTyping", { receiverId: selectedUser._id });
    }
  },

  markMessagesAsSeen: (senderId) => {
    if (!senderId) return;
    const authUserId = useAuthStore.getState().authUser?._id;
    if (!authUserId || senderId === authUserId) return;

    const socket = useAuthStore.getState().socket;
    if (socket?.connected) {
      socket.emit("markMessagesAsSeen", { senderId });
    } else {
      axiosInstance.put(`/messages/seen/${senderId}`).catch(() => {});
    }
  },

  subscribeToMessages: () => {
    const { selectedUser } = get();
    const socket = useAuthStore.getState().socket;
    if (!selectedUser || !socket) return;

    // Ensure no duplicate listeners remain attached
    get().unsubscribeFromMessages();

    const handleNewMessage = (newMessage) => {
      if (!newMessage?._id) return;
      const currentSelected = get().selectedUser;
      const authUserId = useAuthStore.getState().authUser?._id;
      if (!currentSelected || !authUserId) return;

      const isFromSelectedUser =
        newMessage.senderId === currentSelected._id && newMessage.receiverId === authUserId;
      const isMyOwnMessageFromAnotherSession =
        newMessage.senderId === authUserId && newMessage.receiverId === currentSelected._id;

      if (!isFromSelectedUser && !isMyOwnMessageFromAnotherSession) return;

      set((state) => {
        const nextTyping = state.typingUsers.filter((id) => id !== newMessage.senderId);
        if (state.messages.some((m) => m._id === newMessage._id)) {
          return { typingUsers: nextTyping };
        }
        return {
          messages: [...state.messages, newMessage],
          typingUsers: nextTyping,
        };
      });

      if (isFromSelectedUser) {
        get().markMessagesAsSeen(currentSelected._id);
      }
    };

    const handleUserTyping = ({ senderId } = {}) => {
      if (!senderId) return;
      set((state) => ({
        typingUsers: state.typingUsers.includes(senderId)
          ? state.typingUsers
          : [...state.typingUsers, senderId],
      }));

      clearTypingTimeout(senderId);
      const timer = setTimeout(() => {
        typingTimeouts.delete(senderId);
        set((state) => ({
          typingUsers: state.typingUsers.filter((id) => id !== senderId),
        }));
      }, 3500);
      typingTimeouts.set(senderId, timer);
    };

    const handleUserStopTyping = ({ senderId } = {}) => {
      if (!senderId) return;
      clearTypingTimeout(senderId);
      set((state) => ({
        typingUsers: state.typingUsers.filter((id) => id !== senderId),
      }));
    };

    const handleMessagesSeen = ({ receiverId, seenAt } = {}) => {
      const currentSelected = get().selectedUser;
      const authUserId = useAuthStore.getState().authUser?._id;
      if (!currentSelected || receiverId !== currentSelected._id || !authUserId) return;

      set((state) => ({
        messages: state.messages.map((msg) =>
          msg.senderId === authUserId && !msg.seen
            ? { ...msg, seen: true, seenAt: seenAt || new Date().toISOString() }
            : msg
        ),
      }));
    };

    activeHandlers = {
      socket,
      handleNewMessage,
      handleUserTyping,
      handleUserStopTyping,
      handleMessagesSeen,
    };

    socket.on("newMessage", handleNewMessage);
    socket.on("userTyping", handleUserTyping);
    socket.on("userStopTyping", handleUserStopTyping);
    socket.on("messagesSeen", handleMessagesSeen);
  },

  unsubscribeFromMessages: () => {
    if (activeHandlers) {
      const {
        socket,
        handleNewMessage,
        handleUserTyping,
        handleUserStopTyping,
        handleMessagesSeen,
      } = activeHandlers;
      socket?.off("newMessage", handleNewMessage);
      socket?.off("userTyping", handleUserTyping);
      socket?.off("userStopTyping", handleUserStopTyping);
      socket?.off("messagesSeen", handleMessagesSeen);
      activeHandlers = null;
    }

    const socket = useAuthStore.getState().socket;
    if (socket) {
      socket.off("newMessage");
      socket.off("userTyping");
      socket.off("userStopTyping");
      socket.off("messagesSeen");
    }
  },

  setSelectedUser: (selectedUser) => {
    const prevSelected = get().selectedUser;
    if (prevSelected?._id !== selectedUser?._id) {
      if (prevSelected?._id) {
        clearTypingTimeout(prevSelected._id);
      }
      set({ selectedUser, messages: [], messagesError: null, typingUsers: [] });
    } else {
      set({ selectedUser });
    }
  },
}));
