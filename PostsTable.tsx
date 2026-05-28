"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ExternalLink, ChevronDown, ChevronUp, Languages,
  ThumbsUp, ThumbsDown, Minus, Copy, Check,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { usePostsStore } from "@/store/postsStore";
import { CardWrapper } from "@/components/ui/CardWrapper";
import { cn } from "@/lib/utils";
import { translatePost } from "@/lib/api";

const PLATFORM_COLORS: Record<string, string> = {
  reddit: "#FF4500", twitter: "#1DA1F2", youtube: "#FF0000",
  linkedin: "#0A66C2", instagram: "#E1306C", facebook: "#1877F2",
  tiktok: "#69C9D0", news: "#10B981",
};

const PLATFORM_ICONS: Record<string, string> = {
  reddit: "R", twitter: "X", youtube: "YT",
  linkedin: "in", instagram: "IG", facebook: "fb",
  tiktok: "TK", news: "📰",
};

const SENTIMENT_CONFIG = {
  positive: { icon: ThumbsUp, color: "text-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-900/20" },
  negative: { icon: ThumbsDown, color: "text-rose-500", bg: "bg-rose-50 dark:bg-rose-900/20" },
  neutral: { icon: Minus, color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-900/20" },
};

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिंदी" },
  { code: "pa", label: "ਪੰਜਾਬੀ" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "de", label: "Deutsch" },
  { code: "ar", label: "العربية" },
  { code: "zh", label: "中文" },
  { code: "ru", label: "Русский" },
  { code: "ja", label: "日本語" },
];

function PostRow({ post }: { post: any }) {
  const [expanded, setExpanded] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [translatedText, setTranslatedText] = useState<string | null>(null);
  const [selectedLang, setSelectedLang] = useState("en");
  const [copied, setCopied] = useState(false);

  const sentiment = SENTIMENT_CONFIG[post.sentiment?.label as keyof typeof SENTIMENT_CONFIG] || SENTIMENT_CONFIG.neutral;
  const SentimentIcon = sentiment.icon;
  const color = PLATFORM_COLORS[post.platform] || "#6366f1";

  const handleTranslate = async (lang: string) => {
    if (lang === "en") { setTranslatedText(null); return; }
    setTranslating(true);
    try {
      const text = await translatePost(post._id, lang);
      setTranslatedText(text);
      setSelectedLang(lang);
    } catch { } finally { setTranslating(false); }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(post.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      layout
      className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden mb-3 bg-white dark:bg-slate-800 shadow-sm hover:shadow-md transition-shadow"
    >
      {/* Main row */}
      <div className="p-4">
        <div className="flex items-start gap-3">
          {/* Platform badge */}
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center text-white text-[11px] font-bold shrink-0 shadow-sm"
            style={{ backgroundColor: color }}
          >
            {PLATFORM_ICONS[post.platform] || "?"}
          </div>

          <div className="flex-1 min-w-0">
            {/* Username + time */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-sm text-slate-800 dark:text-slate-200">
                @{post.username}
              </span>
              <span className="text-xs text-slate-400">
                {post.posted_at
                  ? formatDistanceToNow(new Date(post.posted_at), { addSuffix: true })
                  : ""}
              </span>
              <span
                className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                style={{ backgroundColor: `${color}20`, color }}
              >
                {post.platform}
              </span>
              {post.category && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-300 font-medium">
                  {post.category.replace(/_/g, " ")}
                </span>
              )}
            </div>

            {/* Summary */}
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 line-clamp-2">
              {post.summary || post.content?.substring(0, 180)}
            </p>

            {/* Footer */}
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              {/* Sentiment */}
              <span className={cn("flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full", sentiment.bg, sentiment.color)}>
                <SentimentIcon className="w-3 h-3" />
                {post.sentiment?.label}
              </span>

              {/* Engagement */}
              {post.engagement && (
                <span className="text-xs text-slate-400">
                  ❤️ {(post.engagement.likes || 0).toLocaleString()}
                  {" · "}
                  💬 {(post.engagement.comments || 0).toLocaleString()}
                </span>
              )}

              {/* Language */}
              <span className="text-xs text-slate-400 uppercase font-mono">
                {post.language}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button onClick={handleCopy} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
            </button>
            {post.post_url && (
              <a href={post.post_url} target="_blank" rel="noopener noreferrer"
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              </a>
            )}
            <button onClick={() => setExpanded(!expanded)}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
              {expanded
                ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
            </button>
          </div>
        </div>
      </div>

      {/* Expanded detail */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="border-t border-slate-100 dark:border-slate-700 px-4 pb-4"
          >
            <div className="pt-3 space-y-3">
              {/* Full content */}
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Original Content</p>
                <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                  {post.content}
                </p>
              </div>

              {/* Translation */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Languages className="w-3.5 h-3.5 text-indigo-500" />
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Translate</p>
                  <select
                    value={selectedLang}
                    onChange={(e) => handleTranslate(e.target.value)}
                    className="text-xs border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-1 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>{l.label}</option>
                    ))}
                  </select>
                  {translating && <span className="text-xs text-indigo-400 animate-pulse">Translating…</span>}
                </div>
                {translatedText && (
                  <p className="text-sm text-slate-700 dark:text-slate-300 bg-indigo-50 dark:bg-indigo-900/20 p-3 rounded-lg">
                    {translatedText}
                  </p>
                )}
              </div>

              {/* Keywords */}
              {post.keywords?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">Keywords</p>
                  <div className="flex flex-wrap gap-1.5">
                    {post.keywords.map((kw: string) => (
                      <span key={kw}
                        className="text-[11px] px-2 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-full">
                        #{kw}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export function PostsTable() {
  const { posts, loading, pagination, fetchPosts, filters } = usePostsStore();

  return (
    <CardWrapper
      title="Live Posts Feed"
      subtitle={`${pagination.total.toLocaleString()} recent posts`}
    >
      {loading && posts.length === 0 ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-slate-100 dark:bg-slate-700 animate-pulse" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <p className="text-lg font-medium mb-2">No posts found</p>
          <p className="text-sm">Try adjusting your filters or trigger a fresh scrape.</p>
        </div>
      ) : (
        <>
          <div className="space-y-0">
            {posts.map((post) => (
              <PostRow key={post._id} post={post} />
            ))}
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100 dark:border-slate-700">
              <p className="text-xs text-slate-500">
                Page {pagination.page} of {pagination.pages}
              </p>
              <div className="flex gap-2">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => fetchPosts({ ...filters, page: pagination.page - 1 })}
                  className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-600 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                >
                  Previous
                </button>
                <button
                  disabled={pagination.page >= pagination.pages}
                  onClick={() => fetchPosts({ ...filters, page: pagination.page + 1 })}
                  className="px-3 py-1.5 text-xs rounded-lg bg-indigo-600 text-white disabled:opacity-40 hover:bg-indigo-700 transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </CardWrapper>
  );
}
