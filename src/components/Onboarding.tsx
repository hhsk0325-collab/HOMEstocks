"use client";

import { useState } from "react";
import { Home, Link2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

// 家族スペースに未所属のユーザー向け：作成 or 招待リンクで参加
export default function Onboarding({ onDone }: { onDone: (householdId: string) => void }) {
  const [name, setName] = useState("");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !name.trim()) return;
    setBusy(true);
    setError("");
    const { data, error } = await createClient().rpc("create_household", { p_name: name.trim() });
    setBusy(false);
    if (error) return setError("作成できませんでした：" + error.message);
    onDone(data as string);
  }

  async function join(e: React.FormEvent) {
    e.preventDefault();
    const token = extractToken(link);
    if (!token) return setError("招待リンクの形式が正しくありません。");
    setBusy(true);
    setError("");
    const { data, error } = await createClient().rpc("accept_invitation", { p_token: token });
    setBusy(false);
    if (error) return setError(/expired/.test(error.message) ? "この招待リンクは期限切れです。新しいリンクをもらってください。" : "参加できませんでした。リンクを確認してください。");
    onDone(data as string);
  }

  const input =
    "w-full rounded-xl border border-line bg-white px-4 py-3.5 text-[16px] outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

  return (
    <div className="pt-safe pb-safe mx-auto min-h-dvh max-w-md px-6">
      <div className="pb-6 pt-14">
        <h1 className="text-[28px] font-bold leading-tight tracking-tight">ようこそ HOME STOCK へ</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-2">
          家族で在庫や買い物を共有する「家族スペース」を作るか、家族からもらった招待リンクで参加してください。
        </p>
      </div>

      <form onSubmit={create} className="rounded-2xl bg-white p-5">
        <div className="mb-3 flex items-center gap-2 text-[17px] font-semibold">
          <Home size={20} className="text-brand-600" /> 家族スペースを作る
        </div>
        <input className={input} placeholder="例：山田家" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
        <p className="mt-2 text-[12px] text-ink-2">よく使う日用品・食品など24品目が在庫に自動で登録されます。</p>
        <button disabled={busy || !name.trim()} className="mt-4 w-full rounded-xl bg-brand-600 py-3.5 text-[16px] font-semibold text-white active:bg-brand-700 disabled:opacity-50">
          作成する
        </button>
      </form>

      <form onSubmit={join} className="mt-4 rounded-2xl bg-white p-5">
        <div className="mb-3 flex items-center gap-2 text-[17px] font-semibold">
          <Link2 size={20} className="text-brand-600" /> 招待リンクで参加する
        </div>
        <input className={input} placeholder="招待リンクを貼り付け" value={link} onChange={(e) => setLink(e.target.value)} inputMode="url" />
        <button disabled={busy || !link.trim()} className="mt-4 w-full rounded-xl border border-brand-600 py-3.5 text-[16px] font-semibold text-brand-700 active:bg-brand-50 disabled:opacity-50">
          参加する
        </button>
      </form>

      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-600">{error}</p>}
    </div>
  );
}

export function extractToken(text: string) {
  const t = text.trim();
  const m = t.match(/[?&]t=([a-f0-9]{16,})/i);
  if (m) return m[1];
  return /^[a-f0-9]{16,}$/i.test(t) ? t : null;
}
