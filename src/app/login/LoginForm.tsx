"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Package } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BASE_PATH, isSupabaseConfigured } from "@/lib/supabase/env";
import { useAuth } from "@/components/AuthProvider";

type Mode = "signin" | "signup";

const errorText = (msg: string) => {
  if (/Invalid login credentials/i.test(msg)) return "メールアドレスまたはパスワードが違います。";
  if (/Email not confirmed/i.test(msg)) return "メールアドレスの確認が済んでいません。届いたメールのリンクを開いてください。";
  if (/already registered/i.test(msg)) return "このメールアドレスはすでに登録されています。ログインしてください。";
  if (/Password should be/i.test(msg)) return "パスワードは8文字以上にしてください。";
  if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) return "通信できませんでした。電波の良い場所でもう一度お試しください。";
  if (/rate limit/i.test(msg)) return "短時間に何度も試行されました。しばらく待ってからお試しください。";
  return "エラーが発生しました：" + msg;
};

export default function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const rawNext = params.get("next") ?? "/";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";
  const { user } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(
    params.get("error_description") || params.get("error") ? "確認リンクが無効か期限切れです。メールアドレスとパスワードでログインをお試しください。" : "",
  );

  // ログイン済みになったら元の画面へ（確認メールのリンクから戻った場合も含む）
  useEffect(() => {
    if (user) router.replace(next);
  }, [user, next, router]);
  const [info, setInfo] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setInfo("");
    const supabase = createClient();
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: name.trim() },
            emailRedirectTo: `${window.location.origin}${BASE_PATH}/login/`,
          },
        });
        if (error) throw error;
        if (!data.session) {
          setInfo(`${email} に確認メールを送りました。メール内のリンクを開くと登録が完了します。`);
          setMode("signin");
        }
      }
    } catch (err) {
      setError(errorText(err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  }

  const input =
    "w-full rounded-xl border border-line bg-white px-4 py-3.5 text-[16px] outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

  return (
    <div className="pt-safe pb-safe mx-auto flex min-h-dvh max-w-md flex-col px-6">
      <div className="flex flex-col items-center pb-8 pt-16">
        <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-[22px] bg-brand-600 text-white shadow-sm">
          <Package size={40} strokeWidth={1.8} />
        </div>
        <h1 className="text-[28px] font-bold tracking-tight">HOME STOCK</h1>
        <p className="mt-1 text-center text-[14px] text-ink-2">家族の暮らしを、もっと便利に。</p>
      </div>

      {!isSupabaseConfigured && (
        <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-[13px] text-amber-800">
          データベースがまだ接続されていません。設定が完了するとログインできるようになります。
        </p>
      )}

      <div className="mb-5 grid grid-cols-2 rounded-xl bg-line/60 p-1 text-[14px] font-semibold">
        {(["signin", "signup"] as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setError("");
            }}
            className={`rounded-lg py-2 transition ${mode === m ? "bg-white shadow-sm" : "text-ink-2"}`}
          >
            {m === "signin" ? "ログイン" : "新規登録"}
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit} className="space-y-3">
        {mode === "signup" && (
          <input className={input} placeholder="表示名（例：ママ、パパ、たろう）" value={name} onChange={(e) => setName(e.target.value)} required maxLength={40} autoComplete="nickname" />
        )}
        <input className={input} type="email" placeholder="メールアドレス" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" inputMode="email" />
        <input
          className={input}
          type="password"
          placeholder={mode === "signup" ? "パスワード（8文字以上）" : "パスワード"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={mode === "signup" ? 8 : undefined}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
        />
        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-600">{error}</p>}
        {info && <p className="rounded-xl bg-brand-50 px-4 py-3 text-[13px] text-brand-700">{info}</p>}
        <button
          type="submit"
          disabled={busy || !isSupabaseConfigured}
          className="w-full rounded-xl bg-brand-600 py-3.5 text-[16px] font-semibold text-white transition active:bg-brand-700 disabled:opacity-50"
        >
          {busy ? "処理中…" : mode === "signin" ? "ログイン" : "登録する"}
        </button>
      </form>
    </div>
  );
}
