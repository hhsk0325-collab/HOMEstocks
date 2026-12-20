"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Package } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { isSupabaseConfigured } from "@/lib/supabase/env";

// ログインしていなければログイン画面へ移動する
export default function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isSupabaseConfigured && !loading && !user) {
      const next = pathname && pathname !== "/" ? `?next=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login/${next}`);
    }
  }, [loading, user, pathname, router]);

  if (isSupabaseConfigured && (loading || !user)) return <Splash />;
  return <>{children}</>;
}

export function Splash() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-surface">
      <div className="flex h-16 w-16 animate-pulse items-center justify-center rounded-[18px] bg-brand-600 text-white">
        <Package size={32} strokeWidth={1.8} />
      </div>
    </div>
  );
}
