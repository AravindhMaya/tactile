"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

const NAV = [
  { href: "/", label: "Blocks" },
  { href: "/changelog", label: "Changelog" },
  { href: "/docs", label: "Docs" },
];

export function HeaderShell({ children }: { children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 border-b border-tactile-line bg-tactile-page/90 backdrop-blur">
      <div data-frame className="mx-auto flex h-16 max-w-[1240px] items-center gap-2 px-4 sm:gap-4 sm:px-6">{children}</div>
    </header>
  );
}

export default function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");

  // Keep the box in step with the URL (e.g. back/forward on the wall).
  useEffect(() => {
    setQuery(params.get("q") ?? "");
  }, [params]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" || pathname.startsWith("/blocks") : pathname.startsWith(href);

  const pushQuery = (q: string, replace: boolean) => {
    const next = new URLSearchParams(pathname === "/" ? params.toString() : "");
    if (q.trim()) next.set("q", q);
    else next.delete("q");
    const url = next.toString() ? `/?${next}` : "/";
    if (replace) router.replace(url, { scroll: false });
    else router.push(url);
  };

  return (
    <HeaderShell>
      <Link href="/" className="flex shrink-0 items-center gap-2 text-base font-semibold tracking-tight text-tactile-ink">
        <span aria-hidden="true" className="grid size-7 place-items-center rounded-lg bg-tactile-ink text-xs font-bold text-tactile-page">
          T
        </span>
        <span className="max-[400px]:sr-only">Tactile</span>
      </Link>
      <nav aria-label="Main" className="flex items-center sm:gap-1">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(item.href) ? "page" : undefined}
            className={`rounded-full px-2.5 py-1.5 text-sm font-medium sm:px-3 transition-colors ${
              isActive(item.href) ? "bg-tactile-soft text-tactile-ink" : "text-tactile-muted hover:text-tactile-ink"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <Link
        href="/saved"
        aria-current={pathname.startsWith("/saved") ? "page" : undefined}
        className={`ml-auto hidden rounded-full px-3 py-1.5 text-sm font-medium sm:block ${
          pathname.startsWith("/saved") ? "bg-tactile-soft text-tactile-ink" : "text-tactile-muted hover:text-tactile-ink"
        }`}
      >
        Saved
      </Link>
      <form
        role="search"
        className="ml-auto flex min-w-0 flex-1 justify-end sm:ml-0 sm:flex-none"
        onSubmit={(e) => {
          e.preventDefault();
          pushQuery(query, pathname === "/");
        }}
      >
        <label className="flex h-10 items-center gap-2 rounded-full border border-tactile-line bg-tactile-page px-3 text-sm text-tactile-muted focus-within:border-tactile-ink w-full max-w-64 min-w-10">
          <Search size={16} aria-hidden="true" />
          <span className="sr-only">Search blocks</span>
          <input
            type="search"
            value={query}
            placeholder="Search blocks"
            onChange={(e) => {
              setQuery(e.target.value);
              if (pathname === "/") pushQuery(e.target.value, true);
            }}
            className="w-full min-w-0 flex-1 bg-transparent text-base text-tactile-ink outline-none placeholder:text-tactile-muted sm:w-auto sm:text-sm"
          />
        </label>
      </form>
      <ThemeToggle />
    </HeaderShell>
  );
}
