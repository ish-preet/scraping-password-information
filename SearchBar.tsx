"use client";

import { useState, useCallback } from "react";
import { Search, X } from "lucide-react";
import { usePostsStore } from "@/store/postsStore";

export function SearchBar() {
  const [value, setValue] = useState("");
  const { setFilters, fetchPosts, filters } = usePostsStore();

  const handleSearch = useCallback(
    (q: string) => {
      const updated = { ...filters, search: q || undefined };
      setFilters(updated);
      fetchPosts(updated);
    },
    [filters, setFilters, fetchPosts]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSearch(value);
  };

  const clear = () => {
    setValue("");
    handleSearch("");
  };

  return (
    <div className="relative flex-1 max-w-md">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Search posts, usernames, summaries…"
        className="w-full pl-9 pr-8 py-2 text-sm bg-slate-100 dark:bg-slate-700 border border-transparent focus:border-indigo-400 focus:bg-white dark:focus:bg-slate-800 rounded-xl outline-none transition-all text-slate-800 dark:text-slate-200 placeholder:text-slate-400"
      />
      {value && (
        <button onClick={clear} className="absolute right-2.5 top-1/2 -translate-y-1/2">
          <X className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600" />
        </button>
      )}
    </div>
  );
}
