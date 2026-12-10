import { create } from "zustand";
import { axiosInstance, getApiErrorMessage, setupAxiosInterceptors } from "../lib/axios.js";
import toast from "react-hot-toast";
import { io } from "socket.io-client";
import { useChatStore } from "./useChatStore";

const BASE_URL = import.meta.env.MODE === "development" ? "http://localhost:5001" : "/";

/** Zustand store managing authenticated user session, profile updates, and Socket.IO lifecycle. */
export const useAuthStore = create((set, get) => ({
  authUser: null,
  isSigningUp: false,
  isLoggingIn: false,
  isUpdatingProfile: false,
  isLoggingOut: false,
  isCheckingAuth: true,
  onlineUsers: [],
  socket: null,
  isSocketConnected: false,

  handleAuthExpired: () => {
    const hadSession = Boolean(get().authUser);
    get().disconnectSocket();
    useChatStore.getState().resetChatState();
    set({ authUser: null });
    if (hadSession) {
      toast.error("Your session expired. Please sign in again.", { id: "session-expired" });
    }
  },

  /** Verifies current session cookie against /auth/check and connects socket if authenticated. */
  checkAuth: async () => {
    try {
      const res = await axiosInstance.get("/auth/check");

      set({ authUser: res.data });
      get().connectSocket();
    } catch (error) {
      if (error.response?.status !== 401) {
        console.error("Error in checkAuth:", error);
      }
      get().disconnectSocket();
      set({ authUser: null });
    } finally {
      set({ isCheckingAuth: false });
    }
  },

  signup: async (data) => {
    set({ isSigningUp: true });
    try {
      const res = await axiosInstance.post("/auth/signup", data);
      set({ authUser: res.data });
      toast.success("Account created successfully", { id: "auth-status" });
      get().connectSocket();
      return true;
    } catch (error) {
      toast.error(getApiErrorMessage(error));
      return false;
    } finally {
      set({ isSigningUp: false });
    }
  },

  login: async (data) => {
    set({ isLoggingIn: true });
    try {
      const res = await axiosInstance.post("/auth/login", data);
      set({ authUser: res.data });
      toast.success("Logged in successfully", { id: "auth-status" });

      get().connectSocket();
      return true;
    } catch (error) {
      toast.error(getApiErrorMessage(error));
      return false;
    } finally {
      set({ isLoggingIn: false });
    }
  },

  logout: async () => {
    if (get().isLoggingOut) return;
    set({ isLoggingOut: true });
    try {
      await axiosInstance.post("/auth/logout");
      toast.success("Logged out successfully", { id: "auth-status" });
    } catch (error) {
      if (error.response?.status !== 401) {
        toast.error(getApiErrorMessage(error), { id: "auth-status" });
        return;
      }
    } finally {
      get().disconnectSocket();
      useChatStore.getState().resetChatState();
      set({ authUser: null, isLoggingOut: false });
    }
  },

  updateProfile: async (data) => {
    set({ isUpdatingProfile: true });

    try {
      const res = await axiosInstance.put("/auth/update-profile", data, {
        withCredentials: true,
      });

      set({ authUser: res.data });
      toast.success("Profile updated successfully");
      return res.data;
    } catch (error) {
      console.error("Error in update profile:", error);
      toast.error(getApiErrorMessage(error, "Failed to update profile"));
      return null;
    } finally {
      set({ isUpdatingProfile: false });
    }
  },

  /** Establishes or reconnects the authenticated Socket.IO client for the active user. */
  connectSocket: () => {
    const { authUser, socket: existingSocket } = get();
    if (!authUser?._id) return;

    if (existingSocket) {
      if (!existingSocket.connected && !existingSocket.active) {
        existingSocket.connect();
      }
      return;
    }

    const socket = io(BASE_URL, {
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    socket.on("connect", () => {
      set({ isSocketConnected: true });
    });

    socket.on("disconnect", () => {
      set({ isSocketConnected: false });
    });

    socket.on("connect_error", (err) => {
      set({ isSocketConnected: false });
      if (err?.message === "Unauthorized") {
        socket.io.opts.reconnection = false;
        get().handleAuthExpired();
      }
    });

    socket.on("getOnlineUsers", (userIds) => {
      set({ onlineUsers: Array.isArray(userIds) ? userIds : [] });
    });

    set({ socket });
  },

  disconnectSocket: () => {
    const { socket } = get();
    if (socket) {
      socket.removeAllListeners();
      socket.disconnect();
    }
    set({ socket: null, onlineUsers: [], isSocketConnected: false });
  },
}));

setupAxiosInterceptors(() => {
  useAuthStore.getState().handleAuthExpired();
});
