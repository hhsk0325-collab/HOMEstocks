"use client";

import { PageHeader, StatusBadge } from "@/components/ui";
import { useHousehold } from "@/components/HouseholdProvider";
import { useInventory } from "@/hooks/useInventory";
import { formatQty, stockStatus, type InventoryItem } from "@/lib/types";

export default function InventoryPage() {
  const { household } = useHousehold();
  const { items, loading, error } = useInventory(household.id);
  const groups = Object.entries(
    items.reduce<Record<string, InventoryItem[]>>((acc, it) => {
      (acc[it.category] ??= []).push(it);
      return acc;
    }, {}),
  );

  return (
    <>
      <PageHeader title="在庫" subtitle={household.name} />
      <p className="mx-5 mb-4 rounded-xl bg-brand-50 px-3 py-2 text-[12px] leading-relaxed text-brand-700">
        数量の変更・商品の追加や編集は次の工程（STEP 4）で使えるようになります。
      </p>
      {error && <p className="mx-5 mb-4 rounded-xl bg-red-50 px-3 py-2 text-[13px] text-red-600">読み込みに失敗しました</p>}
      <div className="space-y-5 px-5 pb-6">
        {loading && <p className="text-center text-[14px] text-ink-2">読み込み中…</p>}
        {groups.map(([cat, list]) => (
          <section key={cat}>
            <h2 className="mb-2 px-1 text-[13px] font-semibold text-ink-2">{cat}</h2>
            <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-white">
              {list.map((it) => (
                <li key={it.id} className="flex items-center justify-between px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[16px] font-medium">{it.name}</p>
                    <p className="text-[12px] text-ink-2">
                      {it.location && `${it.location}・`}最低 {formatQty(it.min_quantity)}
                      {it.unit}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={stockStatus(it)} />
                    <p className="min-w-14 whitespace-nowrap text-right text-[16px] font-semibold tabular-nums">
                      {formatQty(it.quantity)}
                      <span className="text-[12px] font-normal text-ink-2">{it.unit}</span>
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
