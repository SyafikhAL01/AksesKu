"use client";

import Link from "next/link";
import type { ReactNode } from "react";

interface PageShellProps {
  title: string;
  showBackHome?: boolean;
  liveMessage?: string;
  children: ReactNode;
}

export function PageShell({
  title,
  showBackHome = true,
  liveMessage,
  children,
}: PageShellProps) {
  return (
    <main className="flex flex-col gap-5 pb-8">
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-text">{title}</h1>
        {showBackHome && (
          <Link
            href="/beranda"
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border-2 border-text-muted bg-surface px-4 py-2 text-base font-bold text-text"
          >
            Kembali ke Beranda
          </Link>
        )}
      </header>

      <div aria-live="polite" className="sr-only">
        {liveMessage || ""}
      </div>

      {children}
    </main>
  );
}
