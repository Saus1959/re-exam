import type { ExamSource } from "@/types/forum.ts";

interface ExamSourceBadgeProps {
  source?: ExamSource;
  locale: "az" | "en";
}

export default function ExamSourceBadge({
  source = "official",
  locale,
}: ExamSourceBadgeProps) {
  const isOfficial = source === "official";
  const label = isOfficial
    ? locale === "az"
      ? "Rəsmi"
      : "Official"
    : locale === "az"
      ? "İcma"
      : "Community";

  return (
    <span
      className={
        isOfficial
          ? "rounded-md border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono text-xs font-medium text-blue-700"
          : "rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-medium text-emerald-700"
      }
    >
      {label}
    </span>
  );
}
