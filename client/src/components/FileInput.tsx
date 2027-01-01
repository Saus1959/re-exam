"use client";

import { Upload, X } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import type { Locale } from "@/types";

interface FileInputProps {
  onChange?: (file: File | null) => void;
  accept?: string;
  label?: string;
  name?: string;
  locale?: Locale;
  disabled?: boolean;
  className?: string;
}

export default function FileInput({
  onChange,
  accept,
  label,
  name,
  locale = "en",
  disabled = false,
  className = "",
}: FileInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const defaultLabel = locale === "az" ? "Fayl seç" : "Choose file";

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setFileName(file?.name ?? null);
    onChange?.(file);
  }

  function handleClear() {
    if (inputRef.current) inputRef.current.value = "";
    setFileName(null);
    onChange?.(null);
  }

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <label
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-surface px-3 py-1.5 text-xs font-semibold text-navy transition hover:border-zinc-300 focus-within:ring-2 focus-within:ring-brand/40 ${
          disabled ? "pointer-events-none opacity-50" : ""
        }`}
      >
        <Upload size={14} className="shrink-0 text-zinc-500" />
        <span className="max-w-48 truncate">
          {fileName ?? label ?? defaultLabel}
        </span>
        <input
          ref={inputRef}
          name={name}
          type="file"
          accept={accept}
          disabled={disabled}
          onChange={handleChange}
          className="sr-only"
        />
      </label>

      {fileName && !disabled && (
        <button
          type="button"
          onClick={handleClear}
          aria-label={locale === "az" ? "Sil" : "Remove"}
          className="inline-flex size-6 items-center justify-center rounded-md text-zinc-400 transition hover:bg-zinc-100 hover:text-navy"
        >
          <X size={13} />
        </button>
      )}
    </span>
  );
}
