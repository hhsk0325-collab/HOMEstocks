import { Plus } from "lucide-react";
import { PageHeader, PreviewNotice, StatusBadge } from "@/components/ui";
import { sampleInventory } from "@/lib/sample-data";
import { stockStatus } from "@/lib/types";

export default function InventoryPage() {
  const byCategory = Object.entries(
    sampleInventory.reduce<Record<string, typeof sampleInventory>>((acc, it) => {
      (acc[it.category] ??= []).push(it);
      return acc;
    }, {}),
  );
  return (
    <>
      <PageHeader
        title="在庫"
        action={
          <button aria-label="商品を追加" disabled className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-white opacity-50">
            <Plus size={22} />
          </button>
        }
      />
      <PreviewNotice />
      <div className="space-y-5 px-5 pb-6">
        {byCategory.map(([cat, items]) => (
          <section key={cat}>
            <h2 className="mb-2 px-1 text-[13px] font-semibold text-ink-2">{cat}</h2>
            <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-white">
              {items.map((it) => (
                <li key={it.id} className="flex items-center justify-between px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[16px] font-medium">{it.name}</p>
                    <p className="text-[12px] text-ink-2">
                      {it.location}・最低 {it.minQuantity}
                      {it.unit}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={stockStatus(it)} />
                    <p className="min-w-14 whitespace-nowrap text-right text-[16px] font-semibold tabular-nums">
                      {it.quantity}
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
