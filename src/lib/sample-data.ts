// STEP 1 用のサンプルデータ。STEP 2 以降で Supabase のデータに置き換える。
import type { InventoryItem, ShoppingStatus } from "./types";

export const DEFAULT_ITEMS: Omit<InventoryItem, "id" | "quantity">[] = [
  { name: "トイレットペーパー", category: "日用品", unit: "ロール", minQuantity: 4, location: "トイレ収納" },
  { name: "ティッシュ", category: "日用品", unit: "箱", minQuantity: 2, location: "リビング" },
  { name: "洗濯用洗剤", category: "洗剤", unit: "本", minQuantity: 1, location: "洗面所" },
  { name: "柔軟剤", category: "洗剤", unit: "本", minQuantity: 1, location: "洗面所" },
  { name: "食器用洗剤", category: "洗剤", unit: "本", minQuantity: 1, location: "キッチン" },
  { name: "シャンプー", category: "バス用品", unit: "本", minQuantity: 1, location: "浴室" },
  { name: "歯磨き粉", category: "バス用品", unit: "本", minQuantity: 1, location: "洗面所" },
  { name: "卵", category: "食品", unit: "個", minQuantity: 4, location: "冷蔵庫" },
  { name: "牛乳", category: "食品", unit: "本", minQuantity: 1, location: "冷蔵庫" },
  { name: "米", category: "食品", unit: "kg", minQuantity: 2, location: "キッチン" },
  { name: "パン", category: "食品", unit: "袋", minQuantity: 1, location: "キッチン" },
  { name: "ヨーグルト", category: "食品", unit: "個", minQuantity: 2, location: "冷蔵庫" },
  { name: "納豆", category: "食品", unit: "パック", minQuantity: 3, location: "冷蔵庫" },
  { name: "水", category: "飲料", unit: "本", minQuantity: 6, location: "パントリー" },
  { name: "お茶", category: "飲料", unit: "本", minQuantity: 2, location: "パントリー" },
  { name: "醤油", category: "調味料", unit: "本", minQuantity: 1, location: "キッチン" },
  { name: "砂糖", category: "調味料", unit: "袋", minQuantity: 1, location: "キッチン" },
  { name: "塩", category: "調味料", unit: "袋", minQuantity: 1, location: "キッチン" },
];

const sampleQty = [12, 1, 2, 0, 1, 2, 1, 3, 0, 5, 1, 4, 2, 10, 1, 1, 1, 2];

export const sampleInventory: InventoryItem[] = DEFAULT_ITEMS.map((it, i) => ({
  ...it,
  id: `s${i}`,
  quantity: sampleQty[i],
}));

export const sampleShopping: { id: string; name: string; qty: string; by: string; status: ShoppingStatus; memo?: string }[] = [
  { id: "r1", name: "牛乳", qty: "2本", by: "ママ", status: "requested", memo: "低脂肪のもの" },
  { id: "r2", name: "柔軟剤", qty: "1本", by: "パパ", status: "shopping" },
  { id: "r3", name: "卵", qty: "1パック", by: "ママ", status: "requested" },
];

export const sampleMessages = [
  { id: "m1", from: "ママ", text: "牛乳がなくなりました🥛 帰りに買える人いる？", time: "18:02" },
  { id: "m2", from: "パパ", text: "了解！帰りに寄るね", time: "18:05" },
];

export const samplePurchases = [
  { id: "p1", store: "スーパー青葉", item: "トイレットペーパー 12ロール", amount: 498, date: "12/17" },
  { id: "p2", store: "ドラッグストア", item: "シャンプー 詰め替え", amount: 658, date: "12/15" },
];
