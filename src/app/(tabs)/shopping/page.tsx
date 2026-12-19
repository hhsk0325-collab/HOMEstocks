import { ShoppingCart } from "lucide-react";
import { Card, PageHeader, PreviewNotice } from "@/components/ui";
import { sampleShopping } from "@/lib/sample-data";
import type { ShoppingStatus } from "@/lib/types";

const columns: { key: ShoppingStatus; label: string }[] = [
  { key: "requested", label: "買ってほしい" },
  { key: "shopping", label: "買い物中" },
  { key: "bought", label: "買ってきた" },
];

export default function ShoppingPage() {
  return (
    <>
      <PageHeader title="買い物" />
      <PreviewNotice />
      <div className="space-y-4 px-5 pb-6">
        {columns.map((c) => {
          const items = sampleShopping.filter((r) => r.status === c.key);
          return (
            <Card key={c.key}>
              <h2 className="mb-2 text-[17px] font-semibold">
                {c.label} <span className="text-ink-2">{items.length}</span>
              </h2>
              {items.length === 0 ? (
                <p className="py-2 text-[14px] text-ink-2">ありません</p>
              ) : (
                <ul className="divide-y divide-line">
                  {items.map((r) => (
                    <li key={r.id} className="flex items-start gap-3 py-2.5">
                      <ShoppingCart size={18} className="mt-0.5 text-brand-600" />
                      <div>
                        <p className="text-[15px] font-medium">
                          {r.name} <span className="text-ink-2">{r.qty}</span>
                        </p>
                        <p className="text-[12px] text-ink-2">
                          依頼：{r.by}
                          {r.memo && `・${r.memo}`}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          );
        })}
      </div>
    </>
  );
}
