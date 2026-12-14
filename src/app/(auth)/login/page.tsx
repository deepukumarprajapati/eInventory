"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { loginUser } from "@/lib/actions/auth";
import { Button, Card, Input } from "@/components/ui";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col justify-center px-5 py-10">
      <div className="soft-rise">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
          Shop portal
        </p>
        <h1
          className="mt-2 text-4xl font-semibold text-[var(--accent-deep)]"
          style={{ fontFamily: "var(--font-fraunces), serif" }}
        >
          eInventory
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Sign in to bill, stock, and day sales
        </p>
        <Card className="mt-6">
          <form
            action={(fd) => {
              setError(null);
              startTransition(async () => {
                const res = await loginUser(fd);
                if (!res.ok) setError(res.error);
              });
            }}
            className="space-y-3"
          >
            <Input
              label="Email"
              name="email"
              type="email"
              required
              autoComplete="email"
              defaultValue="ganesh@ganeshstore.in"
            />
            <Input
              label="Password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
            />
            {error ? (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </p>
            ) : null}
            <Button type="submit" className="w-full min-h-11" disabled={pending}>
              {pending ? "Signing in…" : "Sign in"}
            </Button>
          </form>
        </Card>
        <p className="mt-4 text-center text-sm text-[var(--muted)]">
          New shop?{" "}
          <Link href="/register" className="font-medium text-[var(--accent)]">
            Create account
          </Link>
        </p>
      </div>
    </main>
  );
}
