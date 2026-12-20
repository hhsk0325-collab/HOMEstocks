import BottomNav from "@/components/BottomNav";
import AuthGate from "@/components/AuthGate";
import { HouseholdProvider } from "@/components/HouseholdProvider";

export default function TabsLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <HouseholdProvider>
        <div className="mx-auto min-h-dvh max-w-lg bg-surface">
          <main className="pt-safe pb-[calc(env(safe-area-inset-bottom)+84px)]">{children}</main>
          <BottomNav />
        </div>
      </HouseholdProvider>
    </AuthGate>
  );
}
