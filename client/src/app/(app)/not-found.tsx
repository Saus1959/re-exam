import Link from "next/link";

export default function AppNotFound() {
  return (
    <section className="mx-auto flex w-full max-w-md flex-col items-start space-y-6 px-4 py-20">
      <div className="space-y-2">
        <span className="inline-block rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-xs font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          404
        </span>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Resource not found
        </h1>
        <p className="text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          This page or item does not exist, or you do not have access to it.
        </p>
      </div>

      <Link
        href="/"
        className="inline-flex h-9 items-center justify-center rounded-lg border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-900"
      >
        Go back
      </Link>
    </section>
  );
}
