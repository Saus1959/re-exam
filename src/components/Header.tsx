"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LanguageDropdown from "@/components/LanguageDropdown";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import ThemeToggle from "@/components/ThemeToggle";
import LogoutButton from "@/components/LogoutButton";
import type { Dict } from "@/i18n";
import type { SessionUser } from "@/lib/auth";
import { SITE } from "@/lib/site";

export default function Header({ user, t }: { user: SessionUser; t: Dict }) {
  const pathname = usePathname();

  const links =
    user.role === "admin"
      ? [
          { href: "/admin", label: t.nav.dashboard, exact: true },
          { href: "/admin/exams", label: t.nav.adminExams },
          { href: "/admin/categories", label: t.cats.title },
          { href: "/admin/users", label: t.nav.users },
          { href: "/admin/results", label: t.nav.results },
        ]
      : [
          { href: "/", label: t.nav.exams, exact: true },
          { href: "/stats", label: t.nav.stats },
        ];
  links.push({ href: "/leaderboard", label: t.board.title });
  links.push({ href: "/profile", label: t.nav.profile });

  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200 bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3">
        <Link
          href={user.role === "admin" ? "/admin" : "/"}
          className="order-1 flex min-w-0 items-center"
        >
          <span className="text-lg font-bold">{SITE.name}</span>
        </Link>

        <div className="order-2 flex shrink-0 items-center gap-3 lg:order-3">
          <span className="hidden text-sm font-bold md:inline">
            <Link href="/profile">{user.name}</Link>
          </span>

          <div className="sm:hidden">
            <LanguageDropdown />
          </div>
          <div className="hidden sm:block">
            <LanguageSwitcher />
          </div>

          <ThemeToggle />
          <LogoutButton />
        </div>

        <nav className="order-3 flex w-full gap-5 overflow-x-auto border-t border-zinc-200 pt-2 text-sm font-semibold lg:order-2 lg:w-auto lg:border-0 lg:pt-0">
          {links.map((l) => {
            const isActive = l.exact
              ? pathname === l.href
              : pathname === l.href || pathname.startsWith(`${l.href}/`);

            return (
              <Link
                key={l.href}
                href={l.href}
                className={`relative whitespace-nowrap pb-2 font-semibold transition after:absolute after:bottom-0 after:left-0 after:h-1 after:rounded-md after:bg-brand after:transition-all ${
                  isActive
                    ? "text-navy after:w-full"
                    : "text-zinc-500 after:w-0 hover:text-navy hover:after:w-full"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
