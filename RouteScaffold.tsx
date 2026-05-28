"use client";

import { useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useAnalyticsStore } from "@/store/analyticsStore";
import { usePostsStore } from "@/store/postsStore";
import { useSocket } from "@/hooks/useSocket";

export function RouteScaffold({ children }: { children: React.ReactNode }) {
  const { fetchAnalytics } = useAnalyticsStore();
  const { fetchPosts } = usePostsStore();
  useSocket();

  useEffect(() => {
    fetchAnalytics();
    fetchPosts({});
  }, [fetchAnalytics, fetchPosts]);

  return <DashboardLayout>{children}</DashboardLayout>;
}
