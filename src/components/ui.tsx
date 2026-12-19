import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { StockStatus } from "@/lib/types";

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <header className="flex items-end justify-between px-5 pb-4 pt-6">
      <div>
        {subtitle && <p className="text-[13px] font-medium text-ink-2">{subtitle}</p>}
        <h1 className="text-[30px] font-bold leading-tight tracking-tight">{title}</h1>
      </div>
      {action}
    </header>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] ${className}`}>{children}</section>;
}

export function SectionTitle({ title, href }: { title: string; href?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-[17px] font-semibold">{title}</h2>
      {href && (
        <Link href={href} className="flex items-center text-[14px] text-brand-600">
          すべて <ChevronRight size={16} />
        </Link>
      )}
    </div>
  );
}

const statusStyle: Record<StockStatus, string> = {
  enough: "bg-brand-50 text-brand-700",
  low: "bg-amber-50 text-amber-700",
  out: "bg-red-50 text-red-600",
};
const statusLabel: Record<StockStatus, string> = { enough: "十分", low: "少ない", out: "なし" };

export function StatusBadge({ status }: { status: StockStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${statusStyle[status]}`}>
      {statusLabel[status]}
    </span>
  );
}

export function EmptyState({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center px-8 py-16 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-600">{icon}</div>
      <p className="text-[17px] font-semibold">{title}</p>
      <p className="mt-1 text-[14px] leading-relaxed text-ink-2">{text}</p>
    </div>
  );
}

export function PreviewNotice() {
  return (
    <p className="mx-5 mb-4 rounded-xl bg-brand-50 px-3 py-2 text-[12px] leading-relaxed text-brand-700">
      プレビュー表示中：表示しているのはサンプルデータです。データベース接続は次の工程で実装します。
    </p>
  );
}
