"use client";

import { useState } from "react";
import type { InventoryItem } from "@/lib/types";

export type ItemFormValues = {
  name: string;
  category: string;
  unit: string;
  min_quantity: number;
  location: string;
  note: string;
  quantity?: number;
};

export const DEFAULT_CATEGORIES = ["日用品", "洗剤", "バス用品", "食品", "飲料", "調味料", "お菓子", "冷凍食品", "医薬品", "その他"];
const UNITS = ["個", "本", "袋", "箱", "パック", "ロール", "kg", "g", "L", "枚", "缶"];

export default function ItemForm({
  initial,
  categories,
  withQuantity,
  submitLabel,
  onSubmit,
}: {
  initial?: Partial<InventoryItem>;
  categories: string[];
  withQuantity?: boolean;
  submitLabel: string;
  onSubmit: (v: ItemFormValues) => Promise<string | null>;
}) {
  const [v, setV] = useState({
    name: initial?.name ?? "",
    category: initial?.category ?? "日用品",
    unit: initial?.unit ?? "個",
    min_quantity: String(initial?.min_quantity ?? 1),
    location: initial?.location ?? "",
    note: initial?.note ?? "",
    quantity: "0",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setV({ ...v, [k]: e.target.value });

  const allCats = Array.from(new Set([...DEFAULT_CATEGORIES, ...categories]));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const min = Number(v.min_quantity);
    const qty = Number(v.quantity);
    if (!v.name.trim()) return setError("商品名を入力してください");
    if (!Number.isFinite(min) || min < 0) return setError("最低在庫数は0以上の数字にしてください");
    if (withQuantity && (!Number.isFinite(qty) || qty < 0)) return setError("数量は0以上の数字にしてください");
    setBusy(true);
    setError("");
    const err = await onSubmit({
      name: v.name.trim(),
      category: v.category.trim() || "その他",
      unit: v.unit.trim() || "個",
      min_quantity: min,
      location: v.location.trim(),
      note: v.note.trim(),
      quantity: withQuantity ? qty : undefined,
    });
    setBusy(false);
    if (err) setError(err);
  }

  const input = "w-full rounded-xl border border-line bg-white px-3.5 py-3 text-[16px] outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";
  const label = "mb-1 block text-[13px] font-medium text-ink-2";

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label className={label}>商品名</label>
        <input className={input} value={v.name} onChange={set("name")} maxLength={60} placeholder="例：トイレットペーパー" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={label}>カテゴリー</label>
          <input className={input} list="hs-categories" value={v.category} onChange={set("category")} maxLength={20} />
          <datalist id="hs-categories">
            {allCats.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>
        <div>
          <label className={label}>単位</label>
          <input className={input} list="hs-units" value={v.unit} onChange={set("unit")} maxLength={10} />
          <datalist id="hs-units">
            {UNITS.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {withQuantity && (
          <div>
            <label className={label}>今の数量</label>
            <input className={input} type="number" inputMode="decimal" min={0} step="any" value={v.quantity} onChange={set("quantity")} />
          </div>
        )}
        <div>
          <label className={label}>最低在庫数</label>
          <input className={input} type="number" inputMode="decimal" min={0} step="any" value={v.min_quantity} onChange={set("min_quantity")} />
        </div>
      </div>
      <p className="-mt-1 text-[12px] text-ink-2">数量が最低在庫数以下になると「少ない」、0になると「なし」と表示されます。</p>
      <div>
        <label className={label}>保管場所</label>
        <input className={input} value={v.location} onChange={set("location")} maxLength={30} placeholder="例：洗面所の棚" />
      </div>
      <div>
        <label className={label}>メモ</label>
        <textarea className={input} rows={2} value={v.note} onChange={set("note")} maxLength={200} placeholder="例：いつものメーカー" />
      </div>
      {error && <p className="rounded-xl bg-red-50 px-3 py-2.5 text-[13px] text-red-600">{error}</p>}
      <button disabled={busy} className="w-full rounded-xl bg-brand-600 py-3.5 text-[16px] font-semibold text-white active:bg-brand-700 disabled:opacity-50">
        {busy ? "保存中…" : submitLabel}
      </button>
    </form>
  );
}
