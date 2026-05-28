import { create } from "zustand";

interface Notification {
  message: string;
  ts: string;
  event: string;
}

interface SocketState {
  connected: boolean;
  notifications: Notification[];
  setConnected: (v: boolean) => void;
  addNotification: (n: Notification) => void;
  clearNotifications: () => void;
}

export const useSocketStore = create<SocketState>((set) => ({
  connected: false,
  notifications: [],

  setConnected: (connected) => set({ connected }),

  addNotification: (notification) =>
    set((state) => ({
      notifications: [notification, ...state.notifications].slice(0, 50),
    })),

  clearNotifications: () => set({ notifications: [] }),
}));
