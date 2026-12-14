"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/pos", label: "Bill", icon: "₹" },
  { href: "/products", label: "Stock", icon: "▣" },
  { href: "/customers", label: "People", icon: "☺" },
  { href: "/bills", label: "History", icon: "☰" },
  { href: "/dashboard", label: "Day", icon: "◉" },
];

export function ShopBottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="mx-auto flex max-w-lg items-stretch justify-between px-1">
        {links.map((link) => {
          const active =
            pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <li key={link.href} className="flex-1">
              <Link
                href={link.href}
                className={`flex flex-col items-center gap-0.5 px-1 py-2 text-[11px] font-semibold ${
                  active ? "text-[var(--accent)]" : "text-[var(--muted)]"
                }`}
              >
                <span
                  className={`flex size-8 items-center justify-center rounded-full text-sm ${
                    active
                      ? "bg-[var(--accent-soft)] text-[var(--accent-deep)]"
                      : "bg-transparent"
                  }`}
                >
                  {link.icon}
                </span>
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
    <aside className="hidden w-60 shrink-0 border-r border-[var(--border)] bg-[var(--surface)]/90 md:flex md:flex-col">
      <div className="border-b border-[var(--border)] px-4 py-5">
        <p
          className="text-lg font-semibold text-[var(--accent-deep)]"
          style={{ fontFamily: "var(--font-fraunces), serif" }}
        >
          eInventory
        </p>
        <p className="mt-2 truncate text-sm font-semibold">{shopName}</p>
        <p className="text-xs capitalize text-[var(--muted)]">
          {role.toLowerCase()}
        </p>
      </div>
      <nav className="flex flex-1 flex-col gap-1 p-3">
        {[...links, ...extra.filter((l) => l.roles.includes(role))].map(
          (link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-[var(--accent-soft)] text-[var(--accent-deep)]"
                    : "text-[var(--foreground)] hover:bg-[var(--hover)]"
                }`}
              >
                {"icon" in link ? `${link.icon}  ` : ""}
                {link.label}
              </Link>
            );
          },
        )}
      </nav>
    </aside>
  );
}
