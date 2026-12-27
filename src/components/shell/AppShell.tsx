"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { Ellipsis, X } from "lucide-react";
import { Logo } from "./Logo";
import { isActive, NAV_ITEMS, type NavItem } from "./nav";

function SideLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const active = isActive(pathname, item.href);
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      title={item.label}
      className={`flex items-center gap-3 rounded-control px-3 py-2.5 font-medium transition-colors max-lg:justify-center ${
        active ? "bg-leaf text-surface" : "text-muted hover:bg-surface hover:text-ink"
      }`}
    >
      <item.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span className="max-lg:sr-only">{item.label}</span>
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const sheet = useRef<HTMLDialogElement>(null);
  const extra = NAV_ITEMS.filter((i) => !i.inBottomBar);
  const extraActive = extra.some((i) => isActive(pathname, i.href));
  const tab = "flex flex-1 flex-col items-center gap-1 py-2 text-xs font-medium";

  return (
    <div className="min-h-dvh md:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-surface focus:p-3">
        Skip to content
      </a>

      <aside className="sticky top-0 hidden h-dvh shrink-0 flex-col gap-6 border-r border-line p-3 md:flex md:w-20 lg:w-64">
        <Link href="/" className="flex items-center gap-2 px-2 pt-2 max-lg:justify-center" aria-label="Planty home">
          <Logo />
          <span className="font-display text-2xl font-bold max-lg:hidden">Planty</span>
        </Link>
        <nav aria-label="Main" className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => <SideLink key={item.href} item={item} pathname={pathname} />)}
        </nav>
      </aside>

      <main id="main" className="mx-auto w-full max-w-4xl px-4 pt-6 pb-28 sm:px-8 md:pb-12">{children}</main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        {NAV_ITEMS.filter((i) => i.inBottomBar).map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`${tab} ${active ? "text-leaf" : "text-muted"}`}>
              <item.icon className="h-5 w-5" aria-hidden="true" />
              {item.short}
            </Link>
          );
        })}
        <button type="button" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()} className={`${tab} ${extraActive ? "text-leaf" : "text-muted"}`}>
          <Ellipsis className="h-5 w-5" aria-hidden="true" />
          More
        </button>
      </nav>

      <dialog
        ref={sheet}
        aria-label="More sections"
        onClick={(e) => e.target === e.currentTarget && sheet.current?.close()}
        className="m-0 mt-auto w-full max-w-none rounded-t-card bg-surface p-0 text-ink backdrop:bg-ink/40"
      >
        <div className="flex flex-col gap-1 p-4">
          <button type="button" onClick={() => sheet.current?.close()} className="self-end rounded-control p-2" aria-label="Close">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          {extra.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => sheet.current?.close()}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
              className="flex items-center gap-3 rounded-control px-3 py-3 font-medium aria-[current=page]:bg-sprout"
            >
              <item.icon className="h-5 w-5" aria-hidden="true" />
              {item.label}
            </Link>
          ))}
        </div>
      </dialog>
    </div>
  );
}
