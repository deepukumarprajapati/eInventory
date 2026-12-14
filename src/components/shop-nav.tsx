"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/pos", label: "Bill" },
  { href: "/products", label: "Stock" },
  { href: "/customers", label: "Customers" },
  { href: "/bills", label: "History" },
  { href: "/dashboard", label: "Day" },
];

export function ShopBottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)] pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="mx-auto flex max-w-lg items-stretch justify-between px-1">
        {links.map((link) => {
          const active =
            pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <li key={link.href} className="flex-1">
              <Link
                href={link.href}
                className={`flex flex-col items-center gap-0.5 px-1 py-2.5 text-[11px] font-medium ${
                  active
                    ? "text-[var(--accent)]"
                    : "text-[var(--muted)]"
                }`}
              >
                <span
                  className={`h-1 w-6 rounded-full ${
                    active ? "bg-[var(--accent)]" : "bg-transparent"
                  }`}
                />
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function ShopSideNav({
  shopName,
  role,
}: {
  shopName: string;
  role: string;
}) {
  const pathname = usePathname();
  const extra = [
    { href: "/staff", label: "Staff", roles: ["OWNER", "MANAGER"] },
    { href: "/settings", label: "Settings", roles: ["OWNER", "MANAGER"] },
  ];

  return (
    <aside className="hidden w-56 shrink-0 border-r border-[var(--border)] bg-[var(--surface)] md:flex md:flex-col">
      <div className="border-b border-[var(--border)] px-4 py-4">
        <p className="text-xs uppercase tracking-wide text-[var(--muted)]">
          eInventory
        </p>
        <p className="mt-1 truncate text-sm font-semibold">{shopName}</p>
        <p className="text-xs text-[var(--muted)]">{role}</p>
      </div>
      <nav className="flex flex-1 flex-col gap-1 p-2">
        {[...links, ...extra.filter((l) => l.roles.includes(role))].map(
          (link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-md px-3 py-2 text-sm ${
                  active
                    ? "bg-[var(--accent-soft)] font-medium text-[var(--accent)]"
                    : "text-[var(--foreground)] hover:bg-[var(--hover)]"
                }`}
              >
                {link.label}
              </Link>
            );
          },
        )}
      </nav>
    </aside>
  );
}
