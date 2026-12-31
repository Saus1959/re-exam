import { KeyRound, Mail, ShieldCheck } from "lucide-react";
import PasswordForm from "@/components/PasswordForm";
import { cardCls, pillCls } from "@/components/ui";
import { getDict } from "@/i18n/server";
import { requireUser } from "@/lib/auth";

export default async function ProfilePage() {
  const user = await requireUser();
  const { t } = await getDict();

  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? "")
    .join("");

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
        <section className={`${cardCls} h-fit space-y-4`}>
          <div className="flex items-center gap-3.5">
            <div className="grid size-12 place-items-center rounded-xl border border-zinc-300 bg-zinc-900 font-mono text-base font-bold text-emerald-400 dark:border-zinc-700">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate font-bold">{user.name}</p>
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-zinc-500">
                <Mail size={12} />
                {user.email}
              </p>
            </div>
          </div>

          <div className="border-t border-zinc-100 pt-3">
            <span className={pillCls}>
              <ShieldCheck size={13} className="text-brand" />
              {user.role === "author" ? user.role : t.roles[user.role]}
            </span>
          </div>
        </section>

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
