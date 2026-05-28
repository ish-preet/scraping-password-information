"use client";

import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Minus, MessageSquare, Globe2, Zap } from "lucide-react";
import { useAnalyticsStore } from "@/store/analyticsStore";
import { cn } from "@/lib/utils";

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.4, ease: "easeOut" },
  }),
};

export function StatsCards() {
  const { analytics, loading } = useAnalyticsStore();
  const summary = analytics?.summary;

  const cards = [
    {
      title: "Total Recent Posts",
      value: summary?.total_posts ?? 0,
      icon: MessageSquare,
      gradient: "from-indigo-500 to-purple-600",
      change: "+12%",
      positive: true,
    },
    {
      title: "Positive Sentiment",
      value: `${summary?.positive_rate ?? 0}%`,
      icon: TrendingUp,
      gradient: "from-emerald-500 to-teal-600",
      change: "+4%",
      positive: true,
    },
    {
      title: "Negative Mentions",
      value: summary?.negative_count ?? 0,
      icon: TrendingDown,
      gradient: "from-rose-500 to-red-600",
      change: "-2%",
      positive: false,
    },
    {
      title: "Neutral Posts",
      value: summary?.neutral_count ?? 0,
      icon: Minus,
      gradient: "from-amber-500 to-orange-600",
      change: "+1%",
      positive: true,
    },
    {
      title: "Active Platforms",
      value: 8,
      icon: Globe2,
      gradient: "from-sky-500 to-blue-600",
      change: "Live",
      positive: true,
    },
    {
      title: "AI Enriched",
      value: `${summary?.total_posts ?? 0}`,
      icon: Zap,
      gradient: "from-violet-500 to-pink-600",
      change: "100%",
      positive: true,
    },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-32 rounded-2xl bg-slate-200 dark:bg-slate-700 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {cards.map((card, i) => (
        <motion.div
          key={card.title}
          custom={i}
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          className={cn(
            "relative overflow-hidden rounded-2xl p-4 text-white shadow-lg",
            `bg-gradient-to-br ${card.gradient}`
          )}
        >
          {/* Glassmorphism overlay */}
          <div className="absolute inset-0 bg-white/10 backdrop-blur-sm" />

          {/* Content */}
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <card.icon className="w-5 h-5 text-white/80" />
              <span
                className={cn(
                  "text-xs font-medium px-2 py-0.5 rounded-full",
                  card.positive
                    ? "bg-white/20 text-white"
                    : "bg-red-500/30 text-white"
                )}
              >
                {card.change}
              </span>
            </div>
            <p className="text-2xl font-bold tracking-tight">
              {typeof card.value === "number"
                ? card.value.toLocaleString()
                : card.value}
            </p>
            <p className="text-xs text-white/70 mt-1 leading-tight">{card.title}</p>
          </div>

          {/* Decorative circle */}
          <div className="absolute -bottom-4 -right-4 w-20 h-20 rounded-full bg-white/10" />
        </motion.div>
      ))}
    </div>
  );
}
