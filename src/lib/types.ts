export type StockStatus = "enough" | "low" | "out";
export type ShoppingStatus = "requested" | "shopping" | "bought";

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  minQuantity: number;
  location: string;
}

export function stockStatus(item: Pick<InventoryItem, "quantity" | "minQuantity">): StockStatus {
  if (item.quantity <= 0) return "out";
  if (item.quantity <= item.minQuantity) return "low";
  return "enough";
}
