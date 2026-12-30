import { redirect } from "next/navigation";
import { Suspense } from "react";
import MyExamsClient from "@/components/MyExamsClient";
import { getDict } from "@/i18n/server";
import { requireUser } from "@/lib/auth";

async function MyExamsContent() {
  const [user, { locale }] = await Promise.all([requireUser(), getDict()]);
  if (user.role === "user") redirect("/become-author");

  return (
    <MyExamsClient
      locale={locale}
      isAdmin={user.role === "admin"}
      editorBasePath="/admin/exams"
    />
  );
}

export default function MyExamsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-16 w-64 animate-pulse rounded-lg bg-zinc-200/70" />
          <div className="h-28 w-full animate-pulse rounded-xl bg-zinc-200/60" />
          <div className="h-28 w-full animate-pulse rounded-xl bg-zinc-200/50" />
        </div>
      }
    >
      <MyExamsContent />
    </Suspense>
  );
}
