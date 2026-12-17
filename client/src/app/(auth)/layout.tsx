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
    <div className="min-h-screen w-full lg:grid lg:grid-cols-[1.1fr_1fr]">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      {/* Left Developer Showcase Panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-zinc-800 bg-zinc-950 p-10 text-zinc-100 lg:flex xl:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-size-[32px_32px]"
        />

        <div className="relative z-10">
          <Logo href="/login" color="white" showImport />
        </div>

        <div className="relative z-10 my-auto max-w-lg space-y-6 py-8">
          <span className="inline-flex items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs text-emerald-400">
            <Code2 size={14} />
            {t.login.heroTag}
          </span>

          <h2 className="text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
            {t.login.heroTitle}
          </h2>
          <p className="text-sm leading-relaxed text-zinc-400">
            {t.login.heroSubtitle}
          </p>

          {/* Code-style Preview Card */}
          <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/90 shadow-xl">
            <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2.5 font-mono text-xs text-zinc-400">
              <span>session.ts</span>
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-400">
                ranked: true
              </span>
            </div>
            <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-zinc-300">
              <code>
                <span className="text-sky-400">const</span> attempt ={" "}
                <span className="text-sky-400">await</span> exam.
                <span className="text-emerald-400">run</span>({"{\n"}
                {"  "}topic:{" "}
                <span className="text-amber-300">&quot;programming&quot;</span>,
                {"\n"}
                {"  "}difficulty:{" "}
                <span className="text-amber-300">&quot;medium&quot;</span>,
                {"\n"}
                {"  "}locale:{" "}
                <span className="text-amber-300">&quot;az | en&quot;</span>,
                {"\n"}
                {"}"});
              </code>
            </pre>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2 text-xs text-zinc-400">
            <div className="flex items-center gap-2 rounded-lg border border-zinc-800/90 bg-zinc-900/50 p-3">
              <Clock size={15} className="shrink-0 text-emerald-400" />
              <span>Timed runs</span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-zinc-800/90 bg-zinc-900/50 p-3">
              <Trophy size={15} className="shrink-0 text-emerald-400" />
              <span>First-try rank</span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-zinc-800/90 bg-zinc-900/50 p-3">
              <CheckCircle2 size={15} className="shrink-0 text-emerald-400" />
              <span>Code review</span>
            </div>
          </div>
        </div>

        <p className="relative z-10 font-mono text-xs text-zinc-500">
          re:exam · AZ / EN bilingual assessment workspace
        </p>
      </aside>

      {/* Right Form Column */}
      <div className="flex min-h-screen flex-col justify-between bg-surface px-5 py-6 sm:px-10">
        <header className="mx-auto flex w-full max-w-md items-center justify-between">
          <div className="lg:hidden">
            <Logo href="/login" size="sm" />
          </div>
          <div className="ml-auto flex items-center gap-2.5">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto my-auto w-full max-w-md py-8">{children}</main>

        <footer className="mx-auto w-full max-w-md font-mono text-xs text-zinc-400">
          {t.appName} · httpOnly JWT session
        </footer>
      </div>
    </div>
  );
}
