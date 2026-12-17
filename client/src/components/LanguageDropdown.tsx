"use client";

import { Check, ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LOCALES } from "@/i18n";
import { useI18n } from "@/i18n/client";
import { setLocaleCookie } from "@/lib/client";
import type { Locale } from "@/types";

export default function LanguageDropdown() {
  const { locale } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const onMouseDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function change(next: Locale) {
    setOpen(false);
    if (next === locale) return;
    setLocaleCookie(next);
    router.refresh();
  }

  return (
    <div ref={ref} className="relative text-xs font-bold sm:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1.5 text-zinc-600 transition hover:text-brand"
      >
        {locale.toUpperCase()}
        <ChevronDown
          size={14}
          className={`transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute right-0 z-50 mt-2 min-w-full overflow-hidden rounded-xl bg-surface p-1 shadow-lg ring-1 ring-zinc-200"
        >
          {LOCALES.map((l) => (
            <li key={l} role="option" aria-selected={l === locale}>
              <button
                type="button"
                onClick={() => change(l)}
                className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-1.5 text-left transition ${
                  l === locale
                    ? "bg-brand text-white dark:text-zinc-950"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-brand"
                }`}
              >
                {l.toUpperCase()}
                {l === locale && <Check size={14} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
