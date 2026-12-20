"use client";

import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Trophy,
  User,
  Users,
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import LanguageDropdown from "@/components/LanguageDropdown";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import Logo from "@/components/Logo";
import LogoutButton from "@/components/LogoutButton";
import ThemeToggle from "@/components/ThemeToggle";
import type { Dict } from "@/i18n";
import type { SessionUser } from "@/lib/auth";
import ScrambleText from "./ui/ScrambleText";

export default function Header({ user, t }: { user: SessionUser; t: Dict }) {
  const pathname = usePathname();

  const links =
    user.role === "admin"
      ? [
          {
            href: "/admin",
            label: t.nav.dashboard,
            icon: LayoutDashboard,
            exact: true,
          },
          { href: "/admin/exams", label: t.nav.adminExams, icon: FileText },
          {
            href: "/admin/categories",
            label: t.cats.title,
            icon: FolderKanban,
          },
          { href: "/admin/users", label: t.nav.users, icon: Users },
          {
            href: "/admin/results",
            label: t.nav.results,
            icon: ClipboardCheck,
          },
          { href: "/leaderboard", label: t.board.title, icon: Trophy },
        ]
      : [
          { href: "/", label: t.nav.exams, icon: BookOpen, exact: true },
          { href: "/stats", label: t.nav.stats, icon: BarChart3 },
          { href: "/leaderboard", label: t.board.title, icon: Trophy },
        ];

  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200/90 bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <div className="order-1 flex items-center">
          <Logo href={user.role === "admin" ? "/admin" : "/"} size="sm" />
        </div>

        <div className="order-2 flex shrink-0 items-center gap-2 lg:order-3">
          <Link
            href="/profile"
            className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              pathname === "/profile"
                ? "border-brand bg-brand-soft text-brand"
                : "border-zinc-200 bg-zinc-50 text-navy hover:border-zinc-300"
            }`}
          >
            <span className="grid size-5 place-items-center rounded bg-zinc-900 font-mono text-[10px] font-bold text-emerald-400 dark:bg-zinc-800">
              {initials || <User size={12} />}
            </span>
            <span className="hidden max-w-28 truncate md:inline">
              {user.name === "Admin" ? (
                <ScrambleText text={user.name} scrambleOnMount admin />
              ) : (
                user.name
              )}
            </span>
          </Link>

          <div className="sm:hidden">
            <LanguageDropdown />
          </div>
          <div className="hidden sm:block">
            <LanguageSwitcher />
          </div>

          <ThemeToggle />
          <LogoutButton />
        </div>

        <nav className="order-3 flex w-full items-center gap-1 overflow-x-auto border-t border-zinc-200 pt-2 text-sm lg:order-2 lg:w-auto lg:border-0 lg:pt-0">
          {links.map((l) => {
            const Icon = l.icon;
            const isActive = l.exact
              ? pathname === l.href
              : pathname === l.href || pathname.startsWith(`${l.href}/`);

            return (
              <Link
                key={l.href}
                href={l.href}
                className={`relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isActive ? "text-brand" : "text-zinc-500 hover:text-navy"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="header-active-nav"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-lg bg-brand-soft ring-1 ring-inset ring-brand/25"
                  />
                )}
                <Icon
                  size={14}
                  className={`relative z-10 ${isActive ? "text-brand" : "text-zinc-400"}`}
                />
                <span className="relative z-10">{l.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
