export type StockStatus = "enough" | "low" | "out";
export type ShoppingStatus = "requested" | "shopping" | "bought" | "cancelled";
export type Role = "owner" | "admin" | "member";

export interface Household {
  id: string;
  name: string;
  created_at: string;
}

export interface Member {
  user_id: string;
  role: Role;
  joined_at: string;
  profiles: { display_name: string } | null;
}

export interface InventoryItem {
  id: string;
  household_id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  min_quantity: number;
  location: string;
  note: string;
  sort_order: number;
}

export function stockStatus(item: Pick<InventoryItem, "quantity" | "min_quantity">): StockStatus {
  if (item.quantity <= 0) return "out";
  if (item.quantity <= item.min_quantity) return "low";
  return "enough";
}

export const roleLabel: Record<Role, string> = { owner: "オーナー", admin: "管理者", member: "メンバー" };

export function formatQty(n: number) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, "");
}
