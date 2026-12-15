import PasswordForm from "@/components/PasswordForm";
import { getDict } from "@/i18n/server";
import { requireUser } from "@/lib/auth";

export default async function ProfilePage() {
  const user = await requireUser();
  const { t } = await getDict();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t.profile.title}</h1>
      <p>{user.name}, {user.email}</p>
      <PasswordForm />
    </div>
  );
}
