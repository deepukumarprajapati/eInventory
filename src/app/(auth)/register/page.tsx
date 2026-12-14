"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { registerShop } from "@/lib/actions/auth";
import { Button, Card, Input } from "@/components/ui";

export default function RegisterPage() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col justify-center px-5 py-10">
      <h1
        className="text-3xl font-semibold text-[var(--accent)]"
        style={{ fontFamily: "var(--font-fraunces), serif" }}
      >
        Open your shop
      </h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Create owner account — takes under a minute
      </p>
      <Card className="mt-6">
        <form
          action={(fd) => {
            setError(null);
            startTransition(async () => {
              const res = await registerShop(fd);
              if (res && !res.ok) setError(res.error);
            });
          }}
          className="space-y-3"
        >
          <Input label="Shop name" name="shopName" required placeholder="Sharma Kirana" />
          <Input label="Your name" name="ownerName" required />
          <Input label="Phone" name="phone" type="tel" placeholder="10-digit mobile" />
          <Input label="Email" name="email" type="email" required />
          <Input
            label="Password"
            name="password"
            type="password"
            required
            minLength={6}
          />
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Creating…" : "Create shop"}
          </Button>
        </form>
      </Card>
      <p className="mt-4 text-center text-sm text-[var(--muted)]">
        Already have an account?{" "}
        <Link href="/login" className="text-[var(--accent)] underline">
          Sign in
        </Link>
      </p>
    </main>
  );
}
