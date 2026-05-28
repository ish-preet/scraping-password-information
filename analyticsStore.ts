import { create } from "zustand";
import { getAnalytics, getClusters, getTrending } from "@/lib/api";

interface AnalyticsState {
  analytics: any | null;
  clusters: any[] | null;
  trending: any[] | null;
  loading: boolean;
  error: string | null;
  fetchAnalytics: () => Promise<void>;
  fetchClusters: () => Promise<void>;
  fetchTrending: () => Promise<void>;
}

export const useAnalyticsStore = create<AnalyticsState>((set) => ({
  analytics: null,
  clusters: null,
  trending: null,
  loading: false,
  error: null,

  fetchAnalytics: async () => {
    set({ loading: true, error: null });
    try {
      const [analyticsData, clustersData, trendingData] = await Promise.all([
        getAnalytics(),
        getClusters(),
        getTrending(),
      ]);
      set({
        analytics: analyticsData,
        clusters: clustersData,
        trending: trendingData,
        loading: false,
      });
    } catch (err: any) {
      set({ error: err.message, loading: false });
    }
  },

  fetchClusters: async () => {
    try {
      const data = await getClusters();
      set({ clusters: data });
    } catch {}
  },

  fetchTrending: async () => {
    try {
      const data = await getTrending();
      set({ trending: data });
    } catch {}
  },
}));
