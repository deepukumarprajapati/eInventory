"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { voidBill } from "@/lib/actions/billing";
import { Button } from "@/components/ui";

export function VoidBillButton({ billId }: { billId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="danger"
      disabled={pending}
      onClick={() => {
        const reason = window.prompt("Void reason?");
        if (!reason) return;
        startTransition(async () => {
          await voidBill(billId, reason);
          router.refresh();
        });
      }}
    >
      {pending ? "Voiding…" : "Void bill"}
    </Button>
  );
}
