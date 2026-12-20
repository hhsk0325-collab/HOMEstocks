"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { Splash } from "@/components/AuthGate";

type Info = { household_id: string; household_name: string; valid: boolean } | null;

export default function InviteView() {
  const token = useSearchParams().get("t") ?? "";
  const { user, loading } = useAuth();
  const router = useRouter();
  const [info, setInfo] = useState<Info | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return setInfo(null);
    createClient()
      .rpc("get_invitation", { p_token: token })
      .then(({ data }) => setInfo(((data as Info[] | null) ?? [])[0] ?? null));
  }, [token]);

  async function join() {
    setBusy(true);
    setError("");
    const { data, error } = await createClient().rpc("accept_invitation", { p_token: token });
    setBusy(false);
    if (error) return setError("参加できませんでした。招待リンクが期限切れの可能性があります。");
    try {
      localStorage.setItem("homestock.currentHousehold", data as string);
    } catch {}
    router.replace("/");
  }

  if (loading || info === undefined) return <Splash />;

  const nextParam = encodeURIComponent(`/invite/?t=${token}`);

  return (
    <div className="pt-safe pb-safe mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
      <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 text-brand-600">
        <Users size={36} />
      </div>
      {!info || !info.valid ? (
        <>
          <h1 className="text-[22px] font-bold">招待リンクが無効です</h1>
          <p className="mt-2 text-[14px] text-ink-2">期限切れか、取り消された可能性があります。家族に新しいリンクを送ってもらってください。</p>
          <Link href="/" className="mt-8 text-[15px] font-semibold text-brand-600">ホームへ</Link>
        </>
      ) : (
        <>
          <p className="text-[14px] text-ink-2">家族スペースへの招待</p>
          <h1 className="mt-1 text-[26px] font-bold">{info.household_name}</h1>
          <p className="mt-3 text-[14px] leading-relaxed text-ink-2">参加すると、在庫・買い物・チャットを家族と共有できます。</p>
          {user ? (
            <button onClick={join} disabled={busy} className="mt-8 w-full rounded-xl bg-brand-600 py-3.5 text-[16px] font-semibold text-white active:bg-brand-700 disabled:opacity-50">
              {busy ? "参加しています…" : "参加する"}
            </button>
          ) : (
            <Link href={`/login/?next=${nextParam}`} className="mt-8 block w-full rounded-xl bg-brand-600 py-3.5 text-[16px] font-semibold text-white">
              ログイン / 新規登録して参加
            </Link>
          )}
          {error && <p className="mt-4 w-full rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-600">{error}</p>}
        </>
      )}
    </div>
  );
}
