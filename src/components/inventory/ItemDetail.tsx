"use client";

import { useEffect, useState } from "react";
import { History, Minus, Pencil, Plus, Trash2 } from "lucide-react";
import Sheet from "@/components/Sheet";
import ItemForm from "./ItemForm";
import { StatusBadge } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { adjust, deleteItem, reasonLabel, setQuantity, updateItem, dbError } from "@/lib/inventory";
import { formatQty, stockStatus, type InventoryItem } from "@/lib/types";

type Movement = {
  id: string;
  delta: number;
  quantity_after: number;
  reason: string;
  note: string;
  created_at: string;
  profiles: { display_name: string } | null;
};

export default function ItemDetail({
  item,
  categories,
  onClose,
  onChanged,
}: {
  item: InventoryItem | null;
  categories: string[];
  onClose: () => void;
  onChanged: () => void;
}) {
  const [mode, setMode] = useState<"view" | "edit" | "delete">("view");
  const [qtyInput, setQtyInput] = useState("");
  const [history, setHistory] = useState<Movement[] | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setMode("view");
    setMsg("");
    setHistory(null);
  }, [item?.id]);

  useEffect(() => {
    if (item) setQtyInput(formatQty(item.quantity));
  }, [item]);

  useEffect(() => {
    if (!item) return;
    createClient()
      .from("inventory_movements")
      .select("id, delta, quantity_after, reason, note, created_at, profiles(display_name)")
      .eq("item_id", item.id)
      .order("created_at", { ascending: false })
      .limit(30)
      .then(({ data }) => setHistory((data ?? []) as unknown as Movement[]));
  }, [item, item?.quantity]);

  if (!item) return null;

  async function step(delta: number) {
    if (!item || busy) return;
    setBusy(true);
    const { error } = await adjust(item.id, delta);
    setBusy(false);
    setMsg(error ? dbError(error) ?? "" : "");
    onChanged();
  }

  async function saveQty() {
    if (!item) return;
    const n = Number(qtyInput);
    if (!Number.isFinite(n) || n < 0) return setMsg("0以上の数字を入力してください");
    if (n === item.quantity) return;
    setBusy(true);
    const { error } = await setQuantity(item.id, n);
    setBusy(false);
    onChanged();
    setMsg(error ? dbError(error) ?? "" : "数量を更新しました");
  }

  async function remove() {
    if (!item) return;
    setBusy(true);
    const err = await deleteItem(item.id);
    setBusy(false);
    if (err) return setMsg(err);
    onChanged();
    onClose();
  }

  return (
    <Sheet open={!!item} onClose={onClose} title={mode === "edit" ? "商品を編集" : item.name}>
      {mode === "edit" ? (
        <ItemForm
          initial={item}
          categories={categories}
          submitLabel="保存する"
          onSubmit={async (v) => {
            const err = await updateItem(item.id, v);
            if (!err) {
              setMode("view");
              onChanged();
            }
            return err;
          }}
        />
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[13px] text-ink-2">
                {item.category}
                {item.location && `・${item.location}`}
              </span>
              <StatusBadge status={stockStatus(item)} />
            </div>
            <div className="flex items-center justify-between">
              <button aria-label="1つ減らす" disabled={busy || item.quantity <= 0} onClick={() => step(-1)} className="flex h-14 w-14 items-center justify-center rounded-full bg-surface text-ink active:bg-line disabled:opacity-40">
                <Minus size={26} />
              </button>
              <div className="text-center">
                <p className="text-[40px] font-bold leading-none tabular-nums">{formatQty(item.quantity)}</p>
                <p className="mt-1 text-[13px] text-ink-2">{item.unit}（最低 {formatQty(item.min_quantity)}）</p>
              </div>
              <button aria-label="1つ増やす" disabled={busy} onClick={() => step(1)} className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white active:bg-brand-700 disabled:opacity-40">
                <Plus size={26} />
              </button>
            </div>
            <div className="mt-4 flex gap-2">
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                aria-label="数量を直接入力"
                value={qtyInput}
                onChange={(e) => setQtyInput(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-line px-3 py-2.5 text-[16px] outline-none focus:border-brand-500"
              />
              <button onClick={saveQty} disabled={busy} className="rounded-xl border border-brand-600 px-4 text-[15px] font-semibold text-brand-700 active:bg-brand-50 disabled:opacity-50">
                数量を設定
              </button>
            </div>
            {item.note && <p className="mt-3 rounded-xl bg-surface px-3 py-2 text-[13px] text-ink-2">{item.note}</p>}
          </div>

          {msg && <p className="rounded-xl bg-brand-50 px-3 py-2.5 text-[13px] text-brand-700">{msg}</p>}

          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setMode("edit")} className="flex items-center justify-center gap-1.5 rounded-xl bg-white py-3 text-[15px] font-semibold active:bg-line/50">
              <Pencil size={16} /> 編集
            </button>
            <button onClick={() => setMode("delete")} className="flex items-center justify-center gap-1.5 rounded-xl bg-white py-3 text-[15px] font-semibold text-red-600 active:bg-red-50">
              <Trash2 size={16} /> 削除
            </button>
          </div>

          {mode === "delete" && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
              <p className="text-[14px] text-red-700">「{item.name}」を削除しますか？ 変更履歴は残ります。</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button onClick={() => setMode("view")} className="rounded-xl bg-white py-2.5 text-[15px] font-semibold">やめる</button>
                <button onClick={remove} disabled={busy} className="rounded-xl bg-red-600 py-2.5 text-[15px] font-semibold text-white disabled:opacity-50">削除する</button>
              </div>
            </div>
          )}

          <div className="rounded-2xl bg-white p-4">
            <h3 className="mb-2 flex items-center gap-1.5 text-[15px] font-semibold">
              <History size={16} className="text-ink-2" /> 変更履歴
            </h3>
            {history === null ? (
              <p className="text-[13px] text-ink-2">読み込み中…</p>
            ) : history.length === 0 ? (
              <p className="text-[13px] text-ink-2">まだ変更はありません</p>
            ) : (
              <ul className="divide-y divide-line">
                {history.map((h) => (
                  <li key={h.id} className="flex items-center justify-between py-2">
                    <div>
                      <p className="text-[14px]">
                        {h.note || reasonLabel[h.reason] || h.reason}
                        <span className="ml-1.5 text-[12px] text-ink-2">{h.profiles?.display_name ?? ""}</span>
                      </p>
                      <p className="text-[12px] text-ink-2">
                        {new Date(h.created_at).toLocaleString("ja-JP", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`text-[15px] font-semibold tabular-nums ${h.delta >= 0 ? "text-brand-700" : "text-red-600"}`}>
                        {h.delta >= 0 ? "+" : ""}
                        {formatQty(h.delta)}
                      </p>
                      <p className="text-[12px] text-ink-2">→ {formatQty(h.quantity_after)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Sheet>
  );
}
