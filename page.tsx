"use client";

import { useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { StatsCards } from "@/components/dashboard/StatsCards";
import { HourlyVolumeChart } from "@/components/charts/HourlyVolumeChart";
import { PlatformChart } from "@/components/charts/PlatformChart";
import { SentimentChart } from "@/components/charts/SentimentChart";
import { CategoryChart } from "@/components/charts/CategoryChart";
import { PostsTable } from "@/components/dashboard/PostsTable";
import { ClusterPanel } from "@/components/dashboard/ClusterPanel";
import { FilterBar } from "@/components/filters/FilterBar";
import { TrendingKeywords } from "@/components/dashboard/TrendingKeywords";
import { useAnalyticsStore } from "@/store/analyticsStore";
import { usePostsStore } from "@/store/postsStore";
import { useSocket } from "@/hooks/useSocket";

export default function DashboardPage() {
  const { fetchAnalytics } = useAnalyticsStore();
  const { fetchPosts } = usePostsStore();
  useSocket(); // Connect real-time WebSocket

  useEffect(() => {
    fetchAnalytics();
    fetchPosts({});
    const interval = setInterval(() => {
      fetchAnalytics();
      fetchPosts({});
    }, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, [fetchAnalytics, fetchPosts]);

  return (
    <DashboardLayout>
      {/* ── Filter Bar ─────────────────────────────────────────────────── */}
      <FilterBar />

      {/* ── Stats Cards ────────────────────────────────────────────────── */}
      <StatsCards />

      {/* ── Chart Grid ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2">
          <HourlyVolumeChart />
        </div>
        <PlatformChart />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <SentimentChart />
        <CategoryChart />
      </div>

      {/* ── Trending + Clusters ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <TrendingKeywords />
        <div className="lg:col-span-2">
          <ClusterPanel />
        </div>
      </div>

      {/* ── Posts Table ─────────────────────────────────────────────────── */}
      <div className="mt-6">
        <PostsTable />
      </div>
    </DashboardLayout>
  );
}
