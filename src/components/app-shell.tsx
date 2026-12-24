"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenText, ChartNoAxesColumn, Home, PlusCircle, ShieldCheck } from "lucide-react";
import { OfflineChip } from "./offline-chip";
import { BiLabel } from "./bi";
import { T } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: T.today, Icon: Home },
  { href: "/lesson", label: T.lesson, Icon: BookOpenText },
  { href: "/make", label: T.storyTab, Icon: PlusCircle },
  { href: "/progress", label: T.progress, Icon: ChartNoAxesColumn },
  { href: "/privacy", label: T.privacy, Icon: ShieldCheck },
] as const;

/** The independent login, reading, practice, board and print screens have no teacher menus. */
const BARE = ["/read/", "/print/", "/practice/", "/board/"];

function Brand() {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-xl font-bold text-white">అ</span>
      <span className="flex min-w-0 flex-col leading-tight text-primary-dark">
        <span lang="te" className="text-xl font-bold">అక్షర</span>
        <span lang="en" className="font-latin text-xs font-semibold">Akshar</span>
      </span>
    </span>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (path === "/login" || BARE.some((p) => path.startsWith(p))) return <>{children}</>;
  return (
    <div className="min-h-dvh lg:pl-60">
      <header className="sticky top-0 z-20 flex min-h-18 items-center justify-between gap-2 border-b border-line bg-surface/95 px-4 py-2.5 backdrop-blur-sm sm:px-6 lg:justify-end">
        <Link href="/" className="lg:hidden"><Brand /></Link>
        <OfflineChip />
      </header>
      <main>{children}</main>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface px-2 py-2 lg:inset-y-0 lg:left-0 lg:right-auto lg:w-60 lg:border-r lg:border-t-0 lg:px-3 lg:py-6">
        <Link href="/" className="mx-2 mb-9 hidden lg:block"><Brand /></Link>
        <ul className="mx-auto flex h-17 max-w-2xl justify-around gap-1 lg:h-auto lg:max-w-none lg:flex-col lg:gap-2">
          {NAV.map(({ href, label, Icon }) => {
            const active = href === "/" ? path === "/" || path.startsWith("/group/") || path.startsWith("/warmup/") || path.startsWith("/check/") || path.startsWith("/questions/") : path.startsWith(href) || (href === "/make" && (path.startsWith("/review/") || path === "/read-aloud"));
            return (
              <li key={href} className="min-w-0 flex-1">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-full min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-sm transition-colors lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:py-4",
                    active ? "bg-accent-wash text-primary-dark" : "text-muted hover:bg-background",
                  )}
                >
                  <Icon size={22} aria-hidden className="shrink-0" />
                  <span className="lg:hidden"><BiLabel label={label} align="center" className="text-[13px]" /></span>
                  <span className="hidden lg:block"><BiLabel label={label} className="text-base" /></span>
                  {active && <span aria-hidden className="ml-auto hidden h-7 w-1 rounded-full bg-primary lg:block" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
