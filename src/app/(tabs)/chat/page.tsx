import { MessageCircle } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/ui";

export default function ChatPage() {
  return (
    <>
      <PageHeader title="家族チャット" />
      <EmptyState icon={<MessageCircle size={28} />} title="チャットは準備中です" text="ログインと家族スペースの作成後に、家族とメッセージや写真をやり取りできるようになります。" />
    </>
  );
}
