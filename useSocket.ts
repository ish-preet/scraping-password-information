"use client";

import { useEffect } from "react";
import { io, Socket } from "socket.io-client";
import { useSocketStore } from "@/store/socketStore";
import { usePostsStore } from "@/store/postsStore";
import { useAnalyticsStore } from "@/store/analyticsStore";

let socket: Socket | null = null;

export function useSocket() {
  const { setConnected, addNotification } = useSocketStore();
  const { fetchPosts, filters } = usePostsStore();
  const { fetchAnalytics } = useAnalyticsStore();

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (socket?.connected) return;

    const token = localStorage.getItem("si_token");
    if (!token) return;

    socket = io(process.env.NEXT_PUBLIC_WS_URL || "http://localhost:5000", {
      auth: { token },
      transports: ["websocket"],
      reconnectionAttempts: 5,
      reconnectionDelay: 3000,
    });

    socket.on("connect", () => {
      setConnected(true);
      console.log("[Socket] Connected");
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    // New post scraped
    socket.on("new_post", (data) => {
      addNotification({
        event: "new_post",
        message: `New ${data.platform} post: "${data.summary}"`,
        ts: data.ts || new Date().toISOString(),
      });
      // Refresh post list and analytics after a short delay
      setTimeout(() => {
        fetchPosts(filters);
        fetchAnalytics();
      }, 2000);
    });

    // Post enriched by NLP
    socket.on("post_enriched", (data) => {
      addNotification({
        event: "post_enriched",
        message: `Post enriched — sentiment: ${data.sentiment?.label}, category: ${data.category}`,
        ts: data.ts || new Date().toISOString(),
      });
    });

    // Post deleted
    socket.on("post_deleted", (data) => {
      addNotification({
        event: "post_deleted",
        message: `Post ${data.id} removed.`,
        ts: data.ts || new Date().toISOString(),
      });
    });

    return () => {
      socket?.disconnect();
      socket = null;
    };
  }, []);
}
