import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { logoutUser } from "@/lib/actions/auth";
import { ShopBottomNav, ShopSideNav } from "@/components/shop-nav";
import { Button } from "@/components/ui";

export default async function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const current = await getCurrentUser();
  if (!current) redirect("/login");

  const { shop, session } = current;

  return (
    <div className="flex min-h-full">
      <ShopSideNav shopName={shop.name} role={session.role} />
      <div className="flex min-h-full flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/85 px-4 py-3 backdrop-blur md:px-6">
          <div className="md:hidden">
            <p className="text-sm font-semibold">{shop.name}</p>
            <p className="text-xs text-[var(--muted)]">{session.name}</p>
          </div>
          <div className="hidden items-center gap-3 md:flex">
            <Link
              href="/pos"
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-deep)]"
            >
              New bill
            </Link>
          </div>
          <form action={logoutUser}>
            <Button type="submit" variant="ghost" className="text-xs">
              Logout
            </Button>
          </form>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 pb-24 md:px-6 md:pb-8">
          {children}
        </main>
        <ShopBottomNav />
      </div>
    </div>
  );
}
