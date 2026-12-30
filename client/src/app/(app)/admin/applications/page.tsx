import { redirect } from "next/navigation";
import { Suspense } from "react";
import AdminApplicationsClient from "@/components/AdminApplicationsClient";
import { getDict } from "@/i18n/server";
import { requireUser } from "@/lib/auth";

async function AdminApplicationsContent() {
  const [user, { locale }] = await Promise.all([requireUser(), getDict()]);
  if (user.role !== "admin") redirect("/");
  return <AdminApplicationsClient locale={locale} />;
}

export default function AdminApplicationsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-14 w-64 animate-pulse rounded-lg bg-zinc-200/70" />
          <div className="h-36 w-full animate-pulse rounded-xl bg-zinc-200/60" />
        </div>
      }
    >
      <AdminApplicationsContent />
    </Suspense>
  );
}
