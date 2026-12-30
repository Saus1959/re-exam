import { Suspense } from "react";
import AttemptsTable from "@/components/AttemptsTable";
import { getDict } from "@/i18n/server";
import { listRecentAttempts } from "@/lib/attempts";

async function AdminResultsContent() {
  const [{ t, locale }, attempts] = await Promise.all([
    getDict(),
    listRecentAttempts(100),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold md:text-4xl">{t.nav.results}</h1>
      <AttemptsTable
        attempts={attempts}
        locale={locale}
        t={t}
        showUser
        canDelete
      />
    </div>
  );
}

function AdminResultsFallback() {
  return (
    <div className="space-y-6">
      <div className="h-9 w-48 animate-pulse rounded-lg bg-neutral-500/15 md:h-10" />
      <div className="h-64 w-full animate-pulse rounded-xl bg-neutral-500/10" />
    </div>
  );
}

export default function AdminResultsPage() {
  return (
    <Suspense fallback={<AdminResultsFallback />}>
      <AdminResultsContent />
    </Suspense>
  );
}
