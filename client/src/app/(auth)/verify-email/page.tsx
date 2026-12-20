import { redirect } from "next/navigation";
import { VerifyEmailForm } from "@/components/VerifyEmailForm";
import { getDict } from "@/i18n/server";

interface VerifyEmailPageProps {
  searchParams: Promise<{
    email?: string | string[];
    cooldown?: string | string[];
  }>;
}

export default async function VerifyEmailPage({
  searchParams,
}: VerifyEmailPageProps) {
  const params = await searchParams;
  const email =
    typeof params.email === "string" ? params.email.trim().toLowerCase() : "";

  // Если открыли /verify-email напрямую без почты — отправляем на вход
  if (!email) {
    redirect("/login");
  }

  const rawCooldown =
    typeof params.cooldown === "string" ? Number(params.cooldown) : 0;
  const initialCooldownSeconds =
    Number.isFinite(rawCooldown) && rawCooldown > 0
      ? Math.min(Math.floor(rawCooldown), 300)
      : 0;

  const { t } = await getDict();

  return (
    <VerifyEmailForm
      key={email}
      email={email}
      t={t}
      initialCooldownSeconds={initialCooldownSeconds}
    />
  );
}
