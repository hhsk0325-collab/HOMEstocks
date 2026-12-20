"use client";

import Link from "next/link";
import { AlertTriangle, Camera, CheckCircle2, ShoppingCart, UserRound } from "lucide-react";
import { Card, PageHeader, SectionTitle, StatusBadge } from "@/components/ui";
import { useHousehold } from "@/components/HouseholdProvider";
import { useInventory } from "@/hooks/useInventory";
import { formatQty, stockStatus } from "@/lib/types";

export default function HomePage() {
  const { household, members } = useHousehold();
  const { items, loading } = useInventory(household.id);
  const statuses = items.map((i) => ({ ...i, status: stockStatus(i) }));
  const count = (s: string) => statuses.filter((x) => x.status === s).length;
  const shortage = statuses
    .filter((s) => s.status !== "enough")
    .sort((a, b) => (a.status === b.status ? a.sort_order - b.sort_order : a.status === "out" ? -1 : 1));

  return (
    <>
      <PageHeader
        subtitle={`${household.name}・${members.length}人`}
        title="HOME STOCK"
        action={
          <Link href="/settings" aria-label="設定" className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink active:opacity-70">
            <UserRound size={20} />
          </Link>
        }
      />
      <div className="space-y-4 px-5 pb-6">
        <Card>
          <SectionTitle title="家の在庫状況" href="/inventory" />
          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat label="十分" value={loading ? "–" : count("enough")} className="bg-brand-50 text-brand-700" />
            <Stat label="少ない" value={loading ? "–" : count("low")} className="bg-amber-50 text-amber-700" />
            <Stat label="なし" value={loading ? "–" : count("out")} className="bg-red-50 text-red-600" />
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-3">
          <Link href="/shopping" className="flex items-center gap-3 rounded-2xl bg-brand-600 p-4 text-white active:opacity-80">
            <ShoppingCart size={22} />
            <span className="text-[15px] font-semibold">買い物を依頼</span>
          </Link>
          <Link href="/history" className="flex items-center gap-3 rounded-2xl bg-white p-4 text-ink active:opacity-80">
            <Camera size={22} className="text-brand-600" />
            <span className="text-[15px] font-semibold">レシート読取</span>
          </Link>
        </div>

        <Card>
          <SectionTitle title="不足している商品" href="/inventory" />
          {!loading && shortage.length === 0 ? (
            <p className="flex items-center gap-2 py-2 text-[14px] text-ink-2">
              <CheckCircle2 size={18} className="text-brand-600" /> 不足している商品はありません
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {shortage.slice(0, 6).map((s) => (
                <li key={s.id} className="flex items-center justify-between py-2.5">
                  <div className="flex items-center gap-3">
                    <AlertTriangle size={18} className={s.status === "out" ? "text-red-500" : "text-amber-500"} />
                    <div>
                      <p className="text-[15px] font-medium">{s.name}</p>
                      <p className="text-[12px] text-ink-2">
                        残り {formatQty(s.quantity)}
                        {s.unit}
                        {s.location && `・${s.location}`}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={s.status} />
                </li>
              ))}
              {shortage.length > 6 && (
                <li className="pt-2.5 text-center text-[13px] text-ink-2">ほか {shortage.length - 6} 品目</li>
              )}
            </ul>
          )}
        </Card>

        <Card>
          <SectionTitle title="買い物依頼" href="/shopping" />
          <p className="text-[14px] text-ink-2">買い物依頼はまだありません。</p>
        </Card>
        <Card>
          <SectionTitle title="最近の家族メッセージ" href="/chat" />
          <p className="text-[14px] text-ink-2">メッセージはまだありません。</p>
        </Card>
        <Card>
          <SectionTitle title="最近の購入" href="/history" />
          <p className="text-[14px] text-ink-2">購入履歴はまだありません。</p>
        </Card>
      </div>
    </>
  );
}

function Stat({ label, value, className }: { label: string; value: number | string; className: string }) {
  return (
    <div className={`rounded-xl py-3 ${className}`}>
      <p className="text-[24px] font-bold tabular-nums">{value}</p>
      <p className="text-[12px] font-semibold">{label}</p>
    </div>
  );
}
