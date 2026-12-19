import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { Card, PageHeader } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata = { title: "設定 | HOME STOCK" };
export const dynamic = "force-dynamic";

async function signOut() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export default async function SettingsPage() {
  if (!isSupabaseConfigured) {
    return (
      <>
        <PageHeader title="設定" />
        <p className="mx-5 text-[14px] text-ink-2">データベース接続後に利用できます。</p>
      </>
    );
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle();

  return (
    <>
      <PageHeader title="設定" />
      <div className="space-y-4 px-5">
        <Card>
          <p className="text-[12px] text-ink-2">表示名</p>
          <p className="text-[17px] font-semibold">{profile?.display_name || "（未設定）"}</p>
          <p className="mt-3 text-[12px] text-ink-2">メールアドレス</p>
          <p className="text-[15px]">{user.email}</p>
        </Card>
        <form action={signOut}>
          <button className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3.5 text-[16px] font-semibold text-red-600 active:bg-red-50">
            <LogOut size={18} /> ログアウト
          </button>
        </form>
      </div>
    </>
  );
}
