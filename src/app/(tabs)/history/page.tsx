import { Receipt } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/ui";

export default function HistoryPage() {
  return (
    <>
      <PageHeader title="購入履歴" />
      <EmptyState icon={<Receipt size={28} />} title="購入履歴は準備中です" text="レシートスキャンで登録した購入内容と、月別の購入金額がここに表示されます。" />
    </>
  );
}
