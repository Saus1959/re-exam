import { redirect } from "next/navigation";
import ThemeToggle from "@/components/ThemeToggle";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { getDict } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth";
import { SITE } from "@/lib/site";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (await getCurrentUser()) redirect("/");
  const { t } = await getDict();

  return (
    <div className="relative grid min-h-screen place-items-center px-4">
      <div className="absolute right-4 top-4">
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
      </div>
      <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-surface p-8">
        <p className="mb-6 text-lg font-bold">{SITE.name}</p>
        {children}
      </div>
    </div>
  );
}
