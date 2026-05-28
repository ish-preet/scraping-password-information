"use client";

import { useState, useRef, useEffect } from "react";
import { Download, FileText, FileSpreadsheet, Loader2 } from "lucide-react";
import { exportCSV, exportPDF } from "@/lib/api";

export function ExportMenu() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState<"csv" | "pdf" | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handle = async (type: "csv" | "pdf") => {
    setLoading(type);
    try {
      if (type === "csv") await exportCSV();
      else await exportPDF();
    } finally {
      setLoading(null);
      setOpen(false);
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-600 hover:border-indigo-400 text-slate-600 dark:text-slate-300 transition-all"
      >
        <Download className="w-4 h-4" />
        Export
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-44 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xl z-50 overflow-hidden">
          <button
            onClick={() => handle("csv")}
            disabled={loading === "csv"}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            {loading === "csv" ? (
              <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
            ) : (
              <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
            )}
            Export CSV
          </button>
          <button
            onClick={() => handle("pdf")}
            disabled={loading === "pdf"}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            {loading === "pdf" ? (
              <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
            ) : (
              <FileText className="w-4 h-4 text-rose-500" />
            )}
            Export PDF
          </button>
        </div>
      )}
    </div>
  );
}
