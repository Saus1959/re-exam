import { redirect } from "next/navigation";
import { Suspense } from "react";
import AdminAuditLogsClient from "@/components/AdminAuditLogsClient";
import { getDict } from "@/i18n/server";
import { requireUser } from "@/lib/auth";

type Query = {
  targetType?: string;
  targetId?: string;
  action?: string;
};

async function AdminAuditLogsContent({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const [user, { locale }, query] = await Promise.all([
    requireUser(),
    getDict(),
    searchParams,
  ]);
  if (user.role !== "admin") redirect("/");

  return (
    <AdminAuditLogsClient
      locale={locale}
      initialTargetType={query.targetType ?? ""}
      initialTargetId={query.targetId ?? ""}
      initialAction={query.action ?? ""}
    />
  );
}

export default function AdminAuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-14 w-64 animate-pulse rounded-lg bg-zinc-200/70" />
          <div className="h-24 w-full animate-pulse rounded-xl bg-zinc-200/60" />
        </div>
      }
    >
      <AdminAuditLogsContent searchParams={searchParams} />
    </Suspense>
  );
}
