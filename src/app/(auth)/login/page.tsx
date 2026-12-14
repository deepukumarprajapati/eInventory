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
      <h1
        className="text-3xl font-semibold text-[var(--accent)]"
        style={{ fontFamily: "var(--font-fraunces), serif" }}
      >
        eInventory
      </h1>
      <p className="mt-1 text-sm text-[var(--muted)]">Sign in to your shop</p>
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
          />
          <Input
            label="Password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
          />
          {error ? (
            <p className="text-sm text-red-600">{error}</p>
          ) : null}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </Card>
      <p className="mt-4 text-center text-sm text-[var(--muted)]">
        New shop?{" "}
        <Link href="/register" className="text-[var(--accent)] underline">
          Create account
        </Link>
      </p>
    </main>
  );
}
