import { KeyRound } from "lucide-react";
import { Suspense } from "react";
import PasswordForm from "@/components/PasswordForm";
import ProfileCard from "@/components/ProfileCard";
import { cardCls } from "@/components/ui";
import { getDict } from "@/i18n/server";
import { requireUser } from "@/lib/auth";

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfileContent />
    </Suspense>
  );
}

async function ProfileContent() {
  const [user, { t, locale }] = await Promise.all([requireUser(), getDict()]);

  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? "")
    .join("");

  const roleLabel = user.role === "author" ? user.role : t.roles[user.role];

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-5">
        <p className="font-mono text-xs font-semibold text-brand">
          // user.profile()
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          {t.profile.title}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">{t.profile.subtitle}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <ProfileCard
          userId={user.id}
          name={user.name}
          email={user.email}
          initials={initials}
          roleLabel={roleLabel}
          initialPicture={user.profilePicture ?? null}
          locale={locale}
        />

        <div className="space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <KeyRound size={15} className="text-brand" />
            {t.profile.changePassword}
          </h2>
          <PasswordForm />
        </div>
      </div>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="border-b border-zinc-200 pb-5">
        <div className="h-3 w-28 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="mt-2.5 h-8 w-48 rounded-lg bg-zinc-200 dark:bg-zinc-800" />
        <div className="mt-2 h-4 w-72 max-w-full rounded bg-zinc-200 dark:bg-zinc-800" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <div className={`${cardCls} h-fit space-y-4`}>
          <div className="flex items-center gap-3.5">
            <div className="size-12 shrink-0 rounded-xl bg-zinc-200 dark:bg-zinc-800" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-4 w-32 rounded bg-zinc-200 dark:bg-zinc-800" />
              <div className="h-3 w-44 max-w-full rounded bg-zinc-200 dark:bg-zinc-800" />
            </div>
          </div>

          <div className="flex items-center gap-2.5 border-t border-zinc-100 pt-3">
            <div className="h-6 w-20 rounded-full bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-8 w-36 rounded-lg bg-zinc-200 dark:bg-zinc-800" />
          </div>
        </div>

        <div className="space-y-3">
          <div className="h-4 w-40 rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className={`${cardCls} space-y-4`}>
            <div className="h-10 rounded-lg bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-10 rounded-lg bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-10 w-36 rounded-lg bg-zinc-200 dark:bg-zinc-800" />
          </div>
        </div>
      </div>
    </div>
  );
}
