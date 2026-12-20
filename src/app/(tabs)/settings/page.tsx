"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Card, PageHeader } from "@/components/ui";
import { useAuth } from "@/components/AuthProvider";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function SettingsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");

  useEffect(() => {
    if (!user) return;
    createClient()
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => setName(data?.display_name ?? ""));
  }, [user]);

  async function signOut() {
    await createClient().auth.signOut();
    router.replace("/login/");
  }

  if (!isSupabaseConfigured) {
    return (
      <>
        <PageHeader title="設定" />
        <p className="mx-5 text-[14px] text-ink-2">データベース接続後に利用できます。</p>
      </>
    );
  }

  return (
    <>
      <PageHeader title="設定" />
      <div className="space-y-4 px-5">
        <Card>
          <p className="text-[12px] text-ink-2">表示名</p>
          <p className="text-[17px] font-semibold">{name || "（未設定）"}</p>
          <p className="mt-3 text-[12px] text-ink-2">メールアドレス</p>
          <p className="text-[15px]">{user?.email}</p>
        </Card>
        <button onClick={signOut} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3.5 text-[16px] font-semibold text-red-600 active:bg-red-50">
          <LogOut size={18} /> ログアウト
        </button>
      </div>
    </>
  );
}
