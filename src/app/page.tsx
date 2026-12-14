import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function HomePage() {
  const current = await getCurrentUser();
  if (current) redirect("/dashboard");

  return (
    <main className="mx-auto flex min-h-full max-w-lg flex-col justify-center px-5 py-12">
      <p
        className="text-4xl font-semibold tracking-tight text-[var(--accent)]"
        style={{ fontFamily: "var(--font-fraunces), serif" }}
      >
        eInventory
      </p>
      <p className="mt-3 text-lg text-[var(--foreground)]">
        Billing, stock, and day sales for kirana & general stores.
      </p>
      <p className="mt-2 text-sm text-[var(--muted)]">
        Barcode billing, GST invoices, staff logins, WhatsApp share — built for
        the Indian counter.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/register"
          className="rounded-lg bg-[var(--accent)] px-4 py-3 text-center text-sm font-medium text-white"
        >
          Start free for your shop
        </Link>
        <Link
          href="/login"
          className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-center text-sm font-medium"
        >
          Staff / owner login
        </Link>
      </div>
    </main>
  );
}
