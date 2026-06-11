"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { cn } from "@/lib/utils";

type ToastKind = "success" | "error" | "info";

interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ToastContextValue {
  notify: (message: string, kind?: ToastKind) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const KIND_CLASS: Record<ToastKind, string> = {
  success: "bg-success text-white",
  error: "bg-danger text-white",
  info: "bg-ink text-white",
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const notify = useCallback((message: string, kind: ToastKind = "success") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, kind, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const errors = toasts.filter((t) => t.kind === "error");
  const polite = toasts.filter((t) => t.kind !== "error");

  const item = (t: Toast) => (
    <div
      key={t.id}
      className={cn(
        "pointer-events-auto w-full max-w-sm rounded-lg px-4 py-3 text-sm font-medium shadow-lg",
        KIND_CLASS[t.kind]
      )}
    >
      {t.message}
    </div>
  );

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      {/* Erros são anunciados de forma assertiva; sucesso/info, de forma educada. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 sm:bottom-6">
        <div role="alert" aria-live="assertive" className="flex w-full flex-col items-center gap-2">
          {errors.map(item)}
        </div>
        <div role="status" className="flex w-full flex-col items-center gap-2">
          {polite.map(item)}
        </div>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast deve ser usado dentro de ToastProvider");
  return ctx;
}
