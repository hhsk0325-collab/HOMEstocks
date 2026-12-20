import BottomNav from "@/components/BottomNav";
import AuthGate from "@/components/AuthGate";

export default function TabsLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <div className="mx-auto min-h-dvh max-w-lg bg-surface">
        <main className="pt-safe pb-[calc(env(safe-area-inset-bottom)+84px)]">{children}</main>
        <BottomNav />
      </div>
    </AuthGate>
  );
}
