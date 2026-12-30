import { Suspense } from "react";
import BecomeAuthorClient from "@/components/BecomeAuthorClient";
import { getDict } from "@/i18n/server";
import { requireUser } from "@/lib/auth";

async function BecomeAuthorContent() {
  const [user, { locale }] = await Promise.all([requireUser(), getDict()]);
  return <BecomeAuthorClient locale={locale} userRole={user.role} />;
}

export default function BecomeAuthorPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-16 w-64 animate-pulse rounded-lg bg-zinc-200/70" />
          <div className="h-64 w-full animate-pulse rounded-xl bg-zinc-200/60" />
        </div>
      }
    >
      <BecomeAuthorContent />
    </Suspense>
  );
}
