import { ShoppingCart } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/ui";

export default function ShoppingPage() {
  return (
    <>
      <PageHeader title="買い物" />
      <EmptyState icon={<ShoppingCart size={28} />} title="買い物依頼は準備中です" text="「買ってほしい・買い物中・買ってきた」を家族で共有できる機能を STEP 5 で実装します。" />
    </>
  );
}
