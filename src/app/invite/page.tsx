import { Suspense } from "react";
import InviteView from "./InviteView";

export const metadata = { title: "家族スペースへの招待 | HOME STOCK" };

export default function InvitePage() {
  return (
    <Suspense>
      <InviteView />
    </Suspense>
  );
}
