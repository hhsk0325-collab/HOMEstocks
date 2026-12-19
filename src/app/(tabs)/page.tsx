import Link from "next/link";
import { AlertTriangle, Camera, Package, ShoppingCart, UserRound } from "lucide-react";
import { Card, PageHeader, PreviewNotice, SectionTitle, StatusBadge } from "@/components/ui";
import { sampleInventory, sampleMessages, samplePurchases, sampleShopping } from "@/lib/sample-data";
import { stockStatus } from "@/lib/types";

export default function HomePage() {
  const statuses = sampleInventory.map((i) => ({ ...i, status: stockStatus(i) }));
  const enough = statuses.filter((s) => s.status === "enough").length;
  const low = statuses.filter((s) => s.status === "low").length;
  const out = statuses.filter((s) => s.status === "out").length;
  const shortage = statuses.filter((s) => s.status !== "enough").sort((a, b) => a.quantity - b.quantity).slice(0, 5);
  const openRequests = sampleShopping.filter((r) => r.status !== "bought");

  return (
    <>
      <PageHeader
        subtitle="家族の暮らしを、もっと便利に。"
        title="HOME STOCK"
        action={
          <Link href="/settings" aria-label="設定" className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink active:opacity-70">
            <UserRound size={20} />
          </Link>
        }
      />
      <PreviewNotice />
      <div className="space-y-4 px-5 pb-6">
        <Card>
          <SectionTitle title="家の在庫状況" href="/inventory" />
          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat label="十分" value={enough} className="bg-brand-50 text-brand-700" />
            <Stat label="少ない" value={low} className="bg-amber-50 text-amber-700" />
            <Stat label="なし" value={out} className="bg-red-50 text-red-600" />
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
          <ul className="divide-y divide-line">
            {shortage.map((s) => (
              <li key={s.id} className="flex items-center justify-between py-2.5">
                <div className="flex items-center gap-3">
                  <AlertTriangle size={18} className={s.status === "out" ? "text-red-500" : "text-amber-500"} />
                  <div>
                    <p className="text-[15px] font-medium">{s.name}</p>
                    <p className="text-[12px] text-ink-2">
                      残り {s.quantity}
                      {s.unit}・{s.location}
                    </p>
                  </div>
                </div>
                <StatusBadge status={s.status} />
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <SectionTitle title="買い物依頼" href="/shopping" />
          <ul className="divide-y divide-line">
            {openRequests.map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="text-[15px] font-medium">
                    {r.name} <span className="text-ink-2">{r.qty}</span>
                  </p>
                  <p className="text-[12px] text-ink-2">依頼：{r.by}</p>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${r.status === "shopping" ? "bg-blue-50 text-blue-600" : "bg-surface text-ink-2"}`}>
                  {r.status === "shopping" ? "買い物中" : "買ってほしい"}
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <SectionTitle title="最近の家族メッセージ" href="/chat" />
          <ul className="space-y-3">
            {sampleMessages.map((m) => (
              <li key={m.id} className="flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[13px] font-semibold text-brand-700">{m.from.slice(0, 1)}</div>
                <div className="min-w-0">
                  <p className="text-[12px] text-ink-2">
                    {m.from}・{m.time}
                  </p>
                  <p className="text-[15px] leading-snug">{m.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <SectionTitle title="最近の購入" href="/history" />
          <ul className="divide-y divide-line">
            {samplePurchases.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-2.5">
                <div className="flex items-center gap-3">
                  <Package size={18} className="text-ink-2" />
                  <div>
                    <p className="text-[15px] font-medium">{p.item}</p>
                    <p className="text-[12px] text-ink-2">
                      {p.date}・{p.store}
                    </p>
                  </div>
                </div>
                <p className="text-[15px] font-semibold tabular-nums">¥{p.amount.toLocaleString()}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <SectionTitle title="家族のお知らせ" />
          <p className="text-[14px] text-ink-2">お知らせはまだありません。</p>
        </Card>
      </div>
    </>
  );
}

function Stat({ label, value, className }: { label: string; value: number; className: string }) {
  return (
    <div className={`rounded-xl py-3 ${className}`}>
      <p className="text-[24px] font-bold tabular-nums">{value}</p>
      <p className="text-[12px] font-semibold">{label}</p>
    </div>
  );
}
