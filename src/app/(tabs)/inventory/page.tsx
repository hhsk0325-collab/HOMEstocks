"use client";

import { useEffect, useMemo, useState } from "react";
import { Minus, Plus, Search } from "lucide-react";
import { PageHeader, StatusBadge } from "@/components/ui";
import Sheet from "@/components/Sheet";
import ItemForm from "@/components/inventory/ItemForm";
import ItemDetail from "@/components/inventory/ItemDetail";
import { useHousehold } from "@/components/HouseholdProvider";
import { useAuth } from "@/components/AuthProvider";
import { useInventory } from "@/hooks/useInventory";
import { adjust, createItem, dbError } from "@/lib/inventory";
import { formatQty, stockStatus, type InventoryItem } from "@/lib/types";

const SHORT = "__short__";

export default function InventoryPage() {
  const { household } = useHousehold();
  const { user } = useAuth();
  const { items, loading, error, reload } = useInventory(household.id);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string>("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [optimistic, setOptimistic] = useState<Record<string, number>>({});
  const [toast, setToast] = useState("");

  // サーバーの最新値が届いたら仮の表示を消す
  useEffect(() => setOptimistic({}), [items]);

  const view = useMemo(() => items.map((i) => (i.id in optimistic ? { ...i, quantity: optimistic[i.id] } : i)), [items, optimistic]);
  const categories = useMemo(() => Array.from(new Set(items.map((i) => i.category))), [items]);
  const shortCount = view.filter((i) => stockStatus(i) !== "enough").length;

  const filtered = view.filter((i) => {
    if (query && !`${i.name}${i.category}${i.location}`.toLowerCase().includes(query.toLowerCase())) return false;
    if (filter === SHORT) return stockStatus(i) !== "enough";
    if (filter) return i.category === filter;
    return true;
  });
  const groups = Object.entries(
    filtered.reduce<Record<string, InventoryItem[]>>((acc, it) => {
      (acc[it.category] ??= []).push(it);
      return acc;
    }, {}),
  );

  async function quick(it: InventoryItem, delta: number) {
    const next = Math.max(0, it.quantity + delta);
    if (next === it.quantity) return;
    setOptimistic((o) => ({ ...o, [it.id]: next }));
    const { error } = await adjust(it.id, delta);
    if (error) {
      setToast(dbError(error) ?? "");
      setOptimistic((o) => {
        const c = { ...o };
        delete c[it.id];
        return c;
      });
    }
    reload();
  }

  const selected = view.find((i) => i.id === selectedId) ?? null;
  const chip = (active: boolean) =>
    `shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition ${active ? "bg-brand-600 text-white" : "bg-white text-ink-2"}`;

  return (
    <>
      <PageHeader
        title="在庫"
        subtitle={household.name}
        action={
          <button aria-label="商品を追加" onClick={() => setAdding(true)} className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-white active:bg-brand-700">
            <Plus size={22} />
          </button>
        }
      />

      <div className="px-5">
        <label className="flex items-center gap-2 rounded-xl bg-line/60 px-3 py-2.5">
          <Search size={18} className="text-ink-2" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="商品を検索" className="min-w-0 flex-1 bg-transparent text-[16px] outline-none" type="search" />
        </label>
      </div>
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto px-5 pb-1">
        <button className={chip(filter === "")} onClick={() => setFilter("")}>すべて</button>
        <button className={chip(filter === SHORT)} onClick={() => setFilter(SHORT)}>不足 {shortCount}</button>
        {categories.map((c) => (
          <button key={c} className={chip(filter === c)} onClick={() => setFilter(c)}>{c}</button>
        ))}
      </div>

      {toast && (
        <p onClick={() => setToast("")} className="mx-5 mt-3 rounded-xl bg-red-50 px-3 py-2 text-[13px] text-red-600">{toast}</p>
      )}
      {error && <p className="mx-5 mt-3 rounded-xl bg-red-50 px-3 py-2 text-[13px] text-red-600">読み込みに失敗しました</p>}

      <div className="mt-4 space-y-5 px-5 pb-6">
        {loading && <p className="text-center text-[14px] text-ink-2">読み込み中…</p>}
        {!loading && filtered.length === 0 && <p className="py-10 text-center text-[14px] text-ink-2">該当する商品はありません</p>}
        {groups.map(([cat, list]) => (
          <section key={cat}>
            <h2 className="mb-2 px-1 text-[13px] font-semibold text-ink-2">{cat}</h2>
            <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-white">
              {list.map((it) => {
                const st = stockStatus(it);
                return (
                  <li key={it.id} className="flex items-center gap-2 py-2.5 pl-4 pr-2">
                    <button onClick={() => setSelectedId(it.id)} className="min-w-0 flex-1 text-left active:opacity-60">
                      <p className="truncate text-[16px] font-medium">{it.name}</p>
                      <div className="mt-0.5 flex items-center gap-2">
                        <StatusBadge status={st} />
                        <span className="truncate text-[12px] text-ink-2">{it.location}</span>
                      </div>
                    </button>
                    <button aria-label={`${it.name}を1つ減らす`} onClick={() => quick(it, -1)} disabled={it.quantity <= 0} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-ink active:bg-line disabled:opacity-30">
                      <Minus size={18} />
                    </button>
                    <p className="w-12 shrink-0 text-center text-[17px] font-semibold tabular-nums">
                      {formatQty(it.quantity)}
                      <span className="block text-[10px] font-normal leading-none text-ink-2">{it.unit}</span>
                    </p>
                    <button aria-label={`${it.name}を1つ増やす`} onClick={() => quick(it, 1)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 active:bg-brand-100">
                      <Plus size={18} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <ItemDetail item={selected} categories={categories} onClose={() => setSelectedId(null)} onChanged={reload} />

      <Sheet open={adding} onClose={() => setAdding(false)} title="商品を追加">
        <ItemForm
          categories={categories}
          withQuantity
          submitLabel="追加する"
          onSubmit={async (v) => {
            if (!user) return "ログインが必要です";
            const err = await createItem(household.id, user.id, v);
            if (!err) {
              setAdding(false);
              setToast("");
              reload();
            }
            return err;
          }}
        />
      </Sheet>
    </>
  );
}
