"use client";

import { useState } from "react";
import QRCode from "qrcode";
import { Copy, QrCode, Share2, UserPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BASE_PATH } from "@/lib/supabase/env";
import { useAuth } from "./AuthProvider";
import { useHousehold } from "./HouseholdProvider";

export default function InviteCard() {
  const { household } = useHousehold();
  const { user } = useAuth();
  const [url, setUrl] = useState("");
  const [qr, setQr] = useState("");
  const [expires, setExpires] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function createInvite() {
    if (!user) return;
    setBusy(true);
    setMsg("");
    const { data, error } = await createClient()
      .from("invitations")
      .insert({ household_id: household.id, created_by: user.id })
      .select("token, expires_at")
      .single();
    setBusy(false);
    if (error || !data) return setMsg("招待リンクを作成できませんでした。");
    const link = `${window.location.origin}${BASE_PATH}/invite/?t=${data.token}`;
    setUrl(link);
    setExpires(new Date(data.expires_at).toLocaleDateString("ja-JP", { month: "long", day: "numeric" }));
    setQr(await QRCode.toDataURL(link, { margin: 1, width: 480, color: { dark: "#1c1c1e", light: "#ffffff" } }));
  }

  async function share() {
    const text = `HOME STOCK の家族スペース「${household.name}」への招待です。`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "HOME STOCK への招待", text, url });
        return;
      } catch {
        return; // キャンセル
      }
    }
    copy();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMsg("リンクをコピーしました");
    } catch {
      setMsg("コピーできませんでした。リンクを長押ししてコピーしてください。");
    }
  }

  return (
    <section className="rounded-2xl bg-white p-4">
      <div className="mb-1 flex items-center gap-2 text-[17px] font-semibold">
        <UserPlus size={20} className="text-brand-600" /> 家族を招待
      </div>
      <p className="mb-4 text-[13px] text-ink-2">招待リンクを LINE などで送るか、QRコードを家族の iPhone のカメラで読み取ってもらいます。</p>
      {!url ? (
        <button onClick={createInvite} disabled={busy} className="w-full rounded-xl bg-brand-600 py-3 text-[15px] font-semibold text-white active:bg-brand-700 disabled:opacity-50">
          {busy ? "作成中…" : "招待リンクを作成"}
        </button>
      ) : (
        <div className="space-y-3">
          {qr && (
            <div className="flex flex-col items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt="招待用QRコード" className="h-52 w-52 rounded-xl border border-line" />
              <p className="mt-2 flex items-center gap-1 text-[12px] text-ink-2"><QrCode size={14} /> カメラで読み取ると参加画面が開きます</p>
            </div>
          )}
          <p className="break-all rounded-xl bg-surface px-3 py-2 text-[12px] text-ink-2 select-all">{url}</p>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={share} className="flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 py-3 text-[15px] font-semibold text-white active:bg-brand-700">
              <Share2 size={17} /> 送る
            </button>
            <button onClick={copy} className="flex items-center justify-center gap-1.5 rounded-xl border border-line py-3 text-[15px] font-semibold active:bg-surface">
              <Copy size={17} /> コピー
            </button>
          </div>
          <p className="text-[12px] text-ink-2">有効期限：{expires}まで・最大10人</p>
        </div>
      )}
      {msg && <p className="mt-3 text-center text-[13px] text-brand-700">{msg}</p>}
    </section>
  );
}
