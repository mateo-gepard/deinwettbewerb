"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/brand-mark";

const NAV_ITEMS = [
  { href: "/", label: "Start", index: "01", icon: "start" },
  { href: "/finden", label: "Finden", index: "02", icon: "find" },
  { href: "/register", label: "Register", index: "03", icon: "register" },
  { href: "/ablage", label: "Ablage", index: "04", icon: "archive" },
] as const;

type NavIconName = (typeof NAV_ITEMS)[number]["icon"];

interface AppShellProps {
  children: ReactNode;
}

function NavIcon({ name }: { name: NavIconName }) {
  if (name === "start") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
        <path d="M4 11.5 12 4l8 7.5V20H4z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M9 20v-5h6v5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    );
  }

  if (name === "find") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
        <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" />
        <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    );
  }

  if (name === "register") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
        <path d="M4 6h16v14H4zM8 3h8v3H8z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M8 11h8M8 15h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <path d="M4 9h16v11H4zM3 5h18v4H3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M9 13h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function isCurrentRoute(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/register" && pathname.startsWith("/wettbewerb/")) return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();

  return (
    <div className="min-h-dvh bg-[#F7F7FB] text-[#19213F]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[15.5rem] flex-col border-r border-[#D9DDEA] bg-[#EEF0F7] lg:flex">
        <Link
          href="/"
          aria-label="DeinWettbewerb – zur Startseite"
          className="mx-6 mt-7 border-b border-[#D9DDEA] pb-7 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[#4D58C7]"
        >
          <BrandMark />
        </Link>

        <div className="mx-6 mt-7 flex items-center justify-between text-[0.66rem] font-bold uppercase tracking-[0.2em] text-[#656D86]">
          <span>Wegweiser</span>
          <span>DE · EU</span>
        </div>

        <nav aria-label="Hauptnavigation" className="mt-3 flex flex-col">
          {NAV_ITEMS.map((item) => {
            const active = isCurrentRoute(pathname, item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`group relative mx-4 my-0.5 grid min-h-[4.2rem] grid-cols-[2.7rem_1fr_auto] items-center gap-3 rounded-xl border border-transparent px-3 transition-[background-color,border-color,transform] focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-offset-0 focus-visible:outline-[#4D58C7] ${
                  active
                    ? "border-[#CFD3E3] bg-white"
                    : "hover:translate-x-1 hover:bg-[#F7F7FB]"
                }`}
              >
                <span className={`grid h-9 w-9 place-items-center rounded-lg border border-[#9AA2BA] ${active ? "bg-[#E7EB83]" : "bg-white/50"}`}>
                  <span className="h-5 w-5">
                    <NavIcon name={item.icon} />
                  </span>
                </span>
                <span className="text-[0.96rem] font-extrabold tracking-[-0.015em]">
                  {item.label}
                </span>
                <span className="font-mono text-[0.62rem] tracking-wider text-[#656D86]">
                  {item.index}
                </span>
                {active && (
                  <span aria-hidden="true" className="absolute -right-px h-8 w-1 rounded-l-full bg-[#4D58C7]" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-[#D9DDEA] px-6 py-6">
          <div className="flex items-end justify-between gap-3">
            <p className="max-w-[8rem] text-xs font-semibold leading-5 text-[#656D86]">
              Kuratiert für Schule, Studium und Ausbildung.
            </p>
            <span className="font-mono text-2xl font-black leading-none">300</span>
          </div>
          <div aria-hidden="true" className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full">
            <span className="w-1/3 bg-[#4D58C7]" />
            <span className="w-1/3 bg-[#CF6C5E]" />
            <span className="w-1/3 bg-[#E7EB83]" />
          </div>
        </div>
      </aside>

      <header className="flex h-[4.5rem] items-center justify-between border-b border-[#D9DDEA] bg-[#EEF0F7] px-4 lg:hidden">
        <Link
          href="/"
          aria-label="DeinWettbewerb – zur Startseite"
          className="focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#4D58C7]"
        >
          <BrandMark />
        </Link>
        <span className="border-l border-[#9AA2BA] pl-3 font-mono text-[0.65rem] font-bold uppercase leading-4 tracking-[0.12em] text-[#656D86]">
          300
          <br />
          Chancen
        </span>
      </header>

      <div className="min-h-[calc(100dvh-4.5rem)] pb-[5.4rem] lg:ml-[15.5rem] lg:min-h-dvh lg:pb-0">
        {children}
      </div>

      <nav
        aria-label="Mobile Hauptnavigation"
        className="fixed inset-x-0 bottom-0 z-50 grid h-[4.9rem] grid-cols-4 border-t border-[#D9DDEA] bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = isCurrentRoute(pathname, item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-w-0 flex-col items-center justify-center gap-1 border-r border-[#D9DDEA] px-1 text-[0.68rem] font-bold last:border-r-0 focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-[#4D58C7] ${
                active ? "bg-[#EEF0FF]" : "bg-white"
              }`}
            >
              <span className="h-[1.35rem] w-[1.35rem]">
                <NavIcon name={item.icon} />
              </span>
              <span className="truncate">{item.label}</span>
              {active && <span aria-hidden="true" className="absolute inset-x-3 top-0 h-1 rounded-b-full bg-[#4D58C7]" />}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
