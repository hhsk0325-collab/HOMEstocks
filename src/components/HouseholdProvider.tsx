"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Household, Member, Role } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import Onboarding from "./Onboarding";
import { Splash } from "./AuthGate";

type HouseholdState = {
  household: Household | null;
  myRole: Role | null;
  members: Member[];
  households: Household[];
  loading: boolean;
  refresh: () => Promise<void>;
  switchHousehold: (id: string) => void;
};

const Ctx = createContext<HouseholdState | null>(null);
const KEY = "homestock.currentHousehold";

export function HouseholdProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [households, setHouseholds] = useState<(Household & { role: Role })[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    const supabase = createClient();
    const { data, error } = await supabase
      .from("household_members")
      .select("role, households(id, name, created_at)")
      .eq("user_id", user.id)
      .order("joined_at");
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    setError("");
    const list = (data ?? [])
      .filter((r) => r.households)
      .map((r) => ({ ...(r.households as unknown as Household), role: r.role as Role }));
    setHouseholds(list);
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(KEY);
    } catch {}
    const id = list.find((h) => h.id === saved)?.id ?? list[0]?.id ?? null;
    setCurrentId(id);
    if (id) {
      const { data: m } = await supabase
        .from("household_members")
        .select("user_id, role, joined_at, profiles(display_name)")
        .eq("household_id", id)
        .order("joined_at");
      setMembers((m ?? []) as unknown as Member[]);
    } else {
      setMembers([]);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const switchHousehold = useCallback(
    (id: string) => {
      try {
        localStorage.setItem(KEY, id);
      } catch {}
      setLoading(true);
      refresh();
    },
    [refresh],
  );

  if (loading) return <Splash />;
  if (error) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-8 text-center">
        <p className="text-[15px] text-ink-2">読み込みに失敗しました。通信環境を確認してください。</p>
        <button onClick={() => { setLoading(true); refresh(); }} className="rounded-xl bg-brand-600 px-6 py-3 font-semibold text-white">
          再読み込み
        </button>
      </div>
    );
  }

  const current = households.find((h) => h.id === currentId) ?? null;
  if (!current) return <Onboarding onDone={(id) => switchHousehold(id)} />;

  return (
    <Ctx.Provider
      value={{ household: current, myRole: current.role, members, households, loading, refresh, switchHousehold }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useHousehold() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useHousehold must be used inside HouseholdProvider");
  return v as HouseholdState & { household: Household };
}
