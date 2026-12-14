"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createStaff, toggleStaffActive } from "@/lib/actions/shop";
import { Button, Card, Input, Select } from "@/components/ui";

type StaffRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  phone: string | null;
};

export function StaffManager({ initial }: { initial: StaffRow[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="mb-3 text-sm font-semibold">Add staff</h2>
        <form
          action={(fd) => {
            setError(null);
            startTransition(async () => {
              const res = await createStaff(fd);
              if (!res.ok) setError(res.error);
              else router.refresh();
            });
          }}
          className="space-y-3"
        >
          <Input label="Name" name="name" required />
          <Input label="Email" name="email" type="email" required />
          <Input label="Phone" name="phone" />
          <Input
            label="Password"
            name="password"
            type="password"
            required
            minLength={6}
          />
          <Select label="Role" name="role" defaultValue="CASHIER">
            <option value="CASHIER">Cashier</option>
            <option value="MANAGER">Manager</option>
            <option value="OWNER">Owner</option>
          </Select>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Add user"}
          </Button>
        </form>
      </Card>

      <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        {initial.map((u) => (
          <li
            key={u.id}
            className="flex items-center justify-between gap-3 px-4 py-3"
          >
            <div>
              <p className="font-medium">
                {u.name}{" "}
                <span className="text-xs text-[var(--muted)]">{u.role}</span>
                {!u.active ? (
                  <span className="ml-2 text-xs text-red-600">disabled</span>
                ) : null}
              </p>
              <p className="text-xs text-[var(--muted)]">{u.email}</p>
            </div>
            <Button
              variant={u.active ? "secondary" : "primary"}
              disabled={pending}
              onClick={() => {
                startTransition(async () => {
                  await toggleStaffActive(u.id);
                  router.refresh();
                });
              }}
            >
              {u.active ? "Disable" : "Enable"}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
