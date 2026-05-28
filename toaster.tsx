"use client";

import { useState, useEffect, createContext, useContext } from "react";
import { X, CheckCircle, AlertCircle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastType = "success" | "error" | "info";

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToasterContextValue {
  toast: (message: string, type?: ToastType) => void;
}

const ToasterContext = createContext<ToasterContextValue>({
  toast: () => {},
});

export function useToast() {
  return useContext(ToasterContext);
}

const ICONS = {
  success: CheckCircle,
  error: AlertCircle,
  info: Info,
};

const COLORS = {
  success: "border-emerald-200 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300",
  error: "border-rose-200 bg-rose-50 dark:bg-rose-900/20 text-rose-700 dark:text-rose-300",
  info: "border-indigo-200 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-300",
};

export function Toaster() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = (message: string, type: ToastType = "info") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  };

  const remove = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  // Expose globally via window for easy usage from non-React code
  useEffect(() => {
    (window as any).__toast = addToast;
  }, []);

  return (
    <ToasterContext.Provider value={{ toast: addToast }}>
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 w-80">
        {toasts.map((t) => {
          const Icon = ICONS[t.type];
          return (
            <div
              key={t.id}
              className={cn(
                "flex items-start gap-3 p-3 rounded-xl border shadow-lg text-sm animate-in slide-in-from-right-full",
                COLORS[t.type]
              )}
            >
              <Icon className="w-4 h-4 mt-0.5 shrink-0" />
              <p className="flex-1">{t.message}</p>
              <button onClick={() => remove(t.id)}>
                <X className="w-3.5 h-3.5 opacity-60 hover:opacity-100" />
              </button>
            </div>
          );
        })}
      </div>
    </ToasterContext.Provider>
  );
}
