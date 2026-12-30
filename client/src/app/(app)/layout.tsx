import { Suspense } from "react";
import Header from "@/components/Header";
import { getDict } from "@/i18n/server";
import { requireUser } from "@/lib/auth";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-8 animate-pulse">…</div>
      }
    >
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}

async function AppShell({ children }: { children: React.ReactNode }) {
  const [user, { t, locale }] = await Promise.all([requireUser(), getDict()]);

  return (
    <>
      <Header user={user} t={t} locale={locale} />
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </>
  );
}
