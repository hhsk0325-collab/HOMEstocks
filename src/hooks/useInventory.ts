"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { InventoryItem } from "@/lib/types";

// 家族の在庫を読み込み、他の家族の変更をリアルタイムに反映する
export function useInventory(householdId: string) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const idsRef = useRef<Set<string>>(new Set());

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
      const list = (data ?? []) as InventoryItem[];
      idsRef.current = new Set(list.map((i) => i.id));
      setItems(list);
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
      // 削除イベントは絞り込みができないため、自分の家族の商品かを ID で確認する
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "inventory_items" }, (payload) => {
        const id = (payload.old as { id?: string }).id;
        if (id && idsRef.current.has(id)) load();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [householdId, load]);

  return { items, loading, error, reload: load };
}
