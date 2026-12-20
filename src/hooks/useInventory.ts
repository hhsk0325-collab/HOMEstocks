"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { InventoryItem } from "@/lib/types";

// 家族の在庫を読み込み、他の家族の変更をリアルタイムに反映する
export function useInventory(householdId: string) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await createClient()
      .from("inventory_items")
      .select("*")
      .eq("household_id", householdId)
      .order("sort_order")
      .order("name");
    if (error) setError(error.message);
    else {
      setError("");
      setItems((data ?? []) as InventoryItem[]);
    }
    setLoading(false);
  }, [householdId]);

  useEffect(() => {
    load();
    const supabase = createClient();
    const channel = supabase
      .channel(`inventory:${householdId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "inventory_items", filter: `household_id=eq.${householdId}` },
        () => load(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [householdId, load]);

  return { items, loading, error, reload: load };
}
