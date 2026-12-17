export default function StatCard({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-surface p-5 shadow-2xs transition hover:border-zinc-300">
      <p className="font-mono text-xs uppercase tracking-wider text-zinc-500">
        {label}
      </p>
      <p className="mt-2 font-mono text-3xl font-bold tracking-tight tabular-nums">
        {value}
      </p>
    </div>
  );
}
