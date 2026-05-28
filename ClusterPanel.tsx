"use client";
// ClusterPanel.tsx
import { motion } from "framer-motion";
import { Layers, Users, TrendingUp } from "lucide-react";
import { useAnalyticsStore } from "@/store/analyticsStore";
import { CardWrapper } from "@/components/ui/CardWrapper";
import { usePostsStore } from "@/store/postsStore";
import { cn } from "@/lib/utils";

const SENTIMENT_COLORS = { positive: "#10b981", negative: "#f43f5e", neutral: "#f59e0b" };

export function ClusterPanel() {
  const { clusters } = useAnalyticsStore();
  const { setFilters, fetchPosts } = usePostsStore();

  const handleClusterClick = (clusterId: string) => {
    setFilters({ cluster_id: clusterId });
    fetchPosts({ cluster_id: clusterId });
  };

  return (
    <CardWrapper title="Topic Clusters" subtitle="AI-grouped similar posts">
      <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
        {(!clusters || clusters.length === 0) ? (
          <p className="text-sm text-slate-400 py-6 text-center">No clusters yet — posts are being analysed.</p>
        ) : (
          clusters.map((cluster: any, i: number) => {
            const sentimentCounts = (cluster.sentiments || []).reduce((acc: any, s: string) => {
              acc[s] = (acc[s] || 0) + 1; return acc;
            }, {});
            const dominant = Object.entries(sentimentCounts).sort((a: any, b: any) => b[1] - a[1])[0]?.[0] || "neutral";

            return (
              <motion.button
                key={cluster._id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                onClick={() => handleClusterClick(cluster._id)}
                className="w-full text-left p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-indigo-900/10 transition-all group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: SENTIMENT_COLORS[dominant as keyof typeof SENTIMENT_COLORS] || "#6366f1" }}
                    />
                    <p className="text-sm text-slate-700 dark:text-slate-200 truncate font-medium">
                      {cluster.sample_post || `Cluster ${i + 1}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 ml-2">
                    <span className="flex items-center gap-1 text-xs text-slate-500">
                      <Users className="w-3 h-3" />
                      {cluster.count}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 bg-slate-100 dark:bg-slate-700 rounded-full text-slate-500 hidden group-hover:block">
                      View
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                  {(cluster.platforms || []).slice(0, 4).map((p: string) => (
                    <span key={p} className="text-[10px] px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded text-slate-500">
                      {p}
                    </span>
                  ))}
                  <span className="text-[10px] text-slate-400">
                    {cluster.top_category?.replace(/_/g, " ")}
                  </span>
                </div>
              </motion.button>
            );
          })
        )}
      </div>
    </CardWrapper>
  );
}
