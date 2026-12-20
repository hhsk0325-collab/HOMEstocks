import { createClient } from "@/lib/supabase/client";
import type { ItemFormValues } from "@/components/inventory/ItemForm";

export const reasonLabel: Record<string, string> = {
  create: "新規登録",
  manual: "手動で変更",
  consume: "使用",
  purchase: "購入",
  receipt: "レシートから追加",
  adjust: "数量を修正",
};

export function dbError(err: { code?: string; message: string } | null): string | null {
  if (!err) return null;
  if (err.code === "23505") return "同じ名前の商品がすでに登録されています。";
  if (/Failed to fetch|NetworkError|Load failed/i.test(err.message)) return "通信できませんでした。電波の良い場所でもう一度お試しください。";
  return "保存できませんでした：" + err.message;
}

export async function adjust(itemId: string, delta: number, reason: "manual" | "consume" | "purchase" = "manual") {
  return createClient().rpc("adjust_inventory", { p_item_id: itemId, p_delta: delta, p_reason: reason, p_note: "" });
}

export async function setQuantity(itemId: string, quantity: number) {
  return createClient().rpc("set_inventory_quantity", { p_item_id: itemId, p_quantity: quantity });
}

export async function createItem(householdId: string, userId: string, v: ItemFormValues) {
  const supabase = createClient();
  const { quantity, ...fields } = v;
  const { data, error } = await supabase
    .from("inventory_items")
    .insert({ ...fields, household_id: householdId, created_by: userId, quantity: 0, sort_order: 1000 })
    .select("id")
    .single();
  if (error) return dbError(error);
  // 初期数量は履歴を残すため RPC で加算
  if (quantity && quantity > 0) {
    const r = await supabase.rpc("adjust_inventory", { p_item_id: data.id, p_delta: quantity, p_reason: "manual", p_note: "新規登録" });
    if (r.error) return dbError(r.error);
  }
  return null;
}

export async function updateItem(itemId: string, v: ItemFormValues) {
  const { quantity: _q, ...fields } = v;
  void _q;
  const { error } = await createClient().from("inventory_items").update(fields).eq("id", itemId);
  return dbError(error);
}

export async function deleteItem(itemId: string) {
  const { error } = await createClient().from("inventory_items").delete().eq("id", itemId);
  return dbError(error);
}
