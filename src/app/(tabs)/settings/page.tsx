"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, LogOut, Pencil } from "lucide-react";
import { Card, PageHeader } from "@/components/ui";
import { useAuth } from "@/components/AuthProvider";
import { useHousehold } from "@/components/HouseholdProvider";
import InviteCard from "@/components/InviteCard";
import { createClient } from "@/lib/supabase/client";
import { roleLabel } from "@/lib/types";

export default function SettingsPage() {
  const { user } = useAuth();
  const { household, members, myRole, refresh } = useHousehold();
  const router = useRouter();
  const me = members.find((m) => m.user_id === user?.id);
  const [name, setName] = useState(me?.profiles?.display_name ?? "");
  const [editingName, setEditingName] = useState(false);
  const [hhName, setHhName] = useState(household.name);
  const [editingHh, setEditingHh] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => setName(me?.profiles?.display_name ?? ""), [me?.profiles?.display_name]);

  async function saveName() {
    if (!user || !name.trim()) return;
    const { error } = await createClient().from("profiles").update({ display_name: name.trim() }).eq("id", user.id);
    setMsg(error ? "保存できませんでした" : "表示名を保存しました");
    setEditingName(false);
    refresh();
  }

  async function saveHousehold() {
    if (!hhName.trim()) return;
    const { error } = await createClient().from("households").update({ name: hhName.trim() }).eq("id", household.id);
    setMsg(error ? "保存できませんでした" : "家族スペース名を保存しました");
    setEditingHh(false);
    refresh();
  }

  async function signOut() {
    await createClient().auth.signOut();
    router.replace("/login/");
  }

  const canAdmin = myRole === "owner" || myRole === "admin";
  const field = "min-w-0 flex-1 rounded-lg border border-line px-3 py-2 text-[16px] outline-none focus:border-brand-500";

  return (
    <>
      <PageHeader title="設定" />
      <div className="space-y-4 px-5 pb-6">
        {msg && <p className="rounded-xl bg-brand-50 px-4 py-2.5 text-[13px] text-brand-700">{msg}</p>}

        <Card>
          <p className="text-[12px] text-ink-2">あなたの表示名</p>
          {editingName ? (
            <div className="mt-1 flex gap-2">
              <input className={field} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoFocus />
              <button onClick={saveName} aria-label="保存" className="rounded-lg bg-brand-600 px-3 text-white"><Check size={18} /></button>
            </div>
          ) : (
            <button onClick={() => setEditingName(true)} className="flex w-full items-center justify-between py-1 text-left">
              <span className="text-[17px] font-semibold">{name || "（未設定）"}</span>
              <Pencil size={16} className="text-ink-2" />
            </button>
          )}
          <p className="mt-3 text-[12px] text-ink-2">メールアドレス</p>
          <p className="text-[15px]">{user?.email}</p>
        </Card>

        <Card>
          <p className="text-[12px] text-ink-2">家族スペース</p>
          {editingHh ? (
            <div className="mt-1 flex gap-2">
              <input className={field} value={hhName} onChange={(e) => setHhName(e.target.value)} maxLength={40} autoFocus />
              <button onClick={saveHousehold} aria-label="保存" className="rounded-lg bg-brand-600 px-3 text-white"><Check size={18} /></button>
            </div>
          ) : (
            <button disabled={!canAdmin} onClick={() => setEditingHh(true)} className="flex w-full items-center justify-between py-1 text-left">
              <span className="text-[17px] font-semibold">{household.name}</span>
              {canAdmin && <Pencil size={16} className="text-ink-2" />}
            </button>
          )}
          <p className="mb-2 mt-4 text-[12px] text-ink-2">メンバー（{members.length}人）</p>
          <ul className="divide-y divide-line">
            {members.map((m) => (
              <li key={m.user_id} className="flex items-center justify-between py-2.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-[14px] font-semibold text-brand-700">
                    {(m.profiles?.display_name || "?").slice(0, 1)}
                  </div>
                  <span className="text-[15px]">
                    {m.profiles?.display_name || "（名前未設定）"}
                    {m.user_id === user?.id && <span className="ml-1 text-[12px] text-ink-2">（あなた）</span>}
                  </span>
                </div>
                <span className="text-[12px] text-ink-2">{roleLabel[m.role]}</span>
              </li>
            ))}
          </ul>
        </Card>

        <InviteCard />

        <button onClick={signOut} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3.5 text-[16px] font-semibold text-red-600 active:bg-red-50">
          <LogOut size={18} /> ログアウト
        </button>
      </div>
    </>
  );
}
