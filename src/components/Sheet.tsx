"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

// iPhone 風のボトムシート
export default function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label="閉じる" className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="pb-safe relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-surface">
        <div className="sticky top-0 z-10 flex items-center justify-between bg-surface/95 px-5 pb-2 pt-4 backdrop-blur">
          <h2 className="text-[18px] font-bold">{title}</h2>
          <button onClick={onClose} aria-label="閉じる" className="flex h-9 w-9 items-center justify-center rounded-full bg-line/70 text-ink-2">
            <X size={18} />
          </button>
        </div>
        <div className="px-5 pb-6">{children}</div>
      </div>
    </div>
  );
}
