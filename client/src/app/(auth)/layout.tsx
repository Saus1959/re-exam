import { CheckCircle2, Clock, Code2, Trophy } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import { getDict } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth";

/** Signed-in users do not need the login page. Inside <Suspense> because it calls the API. */
async function RedirectIfSignedIn() {
  if (await getCurrentUser()) redirect("/");
  return null;
}

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = await getDict();

  return (
    <div className="min-h-dvh w-full overflow-x-clip lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>

      {/*
        Left panel is dark in BOTH themes. Its text uses fixed colors (white / #d4d4d8 / #a1a1aa)
        instead of zinc-* tokens, because the dark theme inverts the zinc scale.
      */}
      <aside className="relative hidden min-w-0 flex-col justify-between overflow-hidden border-r border-zinc-800 bg-zinc-950 p-8 text-white lg:flex xl:p-12 2xl:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-size-[32px_32px]"
        />

        <div className="relative z-10 min-w-0">
          <Logo href="/login" color="white" showImport />
        </div>

        <div className="relative z-10 my-auto w-full min-w-0 max-w-lg space-y-5 py-6 xl:space-y-6 xl:py-8">
          <span className="inline-flex max-w-full items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs text-emerald-400">
            <Code2 size={14} className="shrink-0" />
            <span className="truncate">{t.login.heroTag}</span>
          </span>

          <h2 className="text-2xl font-bold leading-tight tracking-tight text-white xl:text-3xl 2xl:text-4xl">
            {t.login.heroTitle}
          </h2>
          <p className="text-sm leading-relaxed text-[#d4d4d8]">
            {t.login.heroSubtitle}
          </p>

          {/* Code-style Preview Card */}
          <div className="w-full min-w-0 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/90 shadow-xl">
            <div className="flex items-center justify-between gap-3 border-b border-zinc-800 px-4 py-2.5 font-mono text-xs text-[#a1a1aa]">
              <span className="truncate">session.ts</span>
              <span className="shrink-0 rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-400">
                ranked: true
              </span>
            </div>
            <pre className="w-full max-w-full overflow-x-auto p-4 font-mono text-xs leading-6 text-[#e4e4e7]">
              <code>
                <span className="text-sky-400">const</span> attempt ={" "}
                <span className="text-sky-400">await</span> exam.
                <span className="text-emerald-400">run</span>({"{\n"}
                {"  "}topic:{" "}
                <span className="text-[#fcd34d]">&quot;programming&quot;</span>,
                {"\n"}
                {"  "}difficulty:{" "}
                <span className="text-[#fcd34d]">&quot;medium&quot;</span>,
                {"\n"}
                {"  "}locale:{" "}
                <span className="text-[#fcd34d]">&quot;az | en&quot;</span>,
                {"\n"}
                {"}"});
              </code>
            </pre>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1 text-xs text-[#d4d4d8] xl:grid xl:grid-cols-3 xl:gap-3 xl:pt-2">
            <div className="flex min-w-0 items-center gap-2 rounded-lg border border-zinc-800/90 bg-zinc-900/50 px-3 py-2.5">
              <Clock size={15} className="shrink-0 text-emerald-400" />
              <span className="leading-tight">Timed runs</span>
            </div>
            <div className="flex min-w-0 items-center gap-2 rounded-lg border border-zinc-800/90 bg-zinc-900/50 px-3 py-2.5">
              <Trophy size={15} className="shrink-0 text-emerald-400" />
              <span className="leading-tight">First-try rank</span>
            </div>
            <div className="flex min-w-0 items-center gap-2 rounded-lg border border-zinc-800/90 bg-zinc-900/50 px-3 py-2.5">
              <CheckCircle2 size={15} className="shrink-0 text-emerald-400" />
              <span className="leading-tight">Code review</span>
            </div>
          </div>
        </div>

        <p className="relative z-10 min-w-0 font-mono text-xs text-[#a1a1aa]">
          re:exam · AZ / EN bilingual assessment workspace
        </p>
      </aside>

      {/* Right Form Column */}
      <div className="flex min-h-dvh min-w-0 flex-col justify-between bg-surface px-4 py-5 sm:px-8 sm:py-6 lg:px-10">
        <header className="mx-auto flex w-full min-w-0 max-w-md flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 lg:hidden">
            <Logo href="/login" size="sm" />
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2.5">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto my-auto w-full min-w-0 max-w-md py-6 sm:py-8">
          {children}
        </main>

        <footer className="mx-auto w-full min-w-0 max-w-md font-mono text-xs text-zinc-400">
          {t.appName} · httpOnly JWT session
        </footer>
      </div>
    </div>
  );
}
