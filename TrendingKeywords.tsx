"use client";
// TrendingKeywords.tsx
import { motion } from "framer-motion";
import { TrendingUp, Hash } from "lucide-react";
import { useAnalyticsStore } from "@/store/analyticsStore";
import { CardWrapper } from "@/components/ui/CardWrapper";
import { usePostsStore } from "@/store/postsStore";

export function TrendingKeywords() {
  const { trending } = useAnalyticsStore();
  const { setFilters, fetchPosts } = usePostsStore();

  return (
    <CardWrapper title="Trending Keywords" subtitle="Recent keyword frequency">
      <div className="space-y-2">
        {(trending || []).slice(0, 10).map((item: any, i: number) => {
          const max = (trending?.[0]?.count || 1);
          const pct = Math.round((item.count / max) * 100);
          return (
            <motion.button
              key={item._id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => { setFilters({ search: item._id }); fetchPosts({ search: item._id }); }}
              className="w-full text-left group"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="flex items-center gap-1.5 text-sm text-slate-700 dark:text-slate-300 font-medium group-hover:text-indigo-600 transition-colors">
                  <Hash className="w-3 h-3 text-slate-400" />
                  {item._id}
                </span>
                <span className="text-xs text-slate-400">{item.count}</span>
              </div>
              <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.6, delay: i * 0.05 }}
                  className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
                />
              </div>
            </motion.button>
          );
        })}
      </div>
    </CardWrapper>
  );
}
