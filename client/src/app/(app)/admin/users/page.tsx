import { Suspense } from "react";
import CreateUserForm from "@/components/CreateUserForm";
import DeleteButton from "@/components/DeleteButton";
import RevokeAuthorButton from "@/components/RevokeAuthorButton";
import RoleSelect from "@/components/RoleSelect";
import { tdCls, thCls } from "@/components/ui";
import { getDict } from "@/i18n/server";
import { requireAdmin } from "@/lib/auth";
import { listUsers } from "@/lib/stats";
import { formatDate } from "@/lib/utils";

async function AdminUsersContent() {
  const me = await requireAdmin();
  const [{ t, locale }, users] = await Promise.all([getDict(), listUsers()]);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold md:text-4xl">
        {t.adminUsers.title}
      </h1>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="overflow-x-auto rounded-xl ring-1 ring-zinc-200">
          <table className="w-full min-w-[900px]">
            <thead className="bg-zinc-50">
              <tr>
                <th className={thCls}>{t.common.name}</th>
                <th className={thCls}>{t.common.email}</th>
                <th className={thCls}>{t.common.role}</th>
                <th className={thCls}>{t.adminUsers.created}</th>
                <th className={thCls} />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className={`${tdCls} font-semibold`}>{u.name}</td>
                  <td className={`${tdCls} text-zinc-600`}>{u.email}</td>
                  <td className={tdCls}>
                    {u.id === me.id ? (
                      u.role === "author" ? (
                        "author"
                      ) : (
                        t.roles[u.role]
                      )
                    ) : (
                      <RoleSelect userId={u.id} role={u.role} />
                    )}{" "}
                  </td>{" "}
                  <td className={`${tdCls} text-zinc-500`}>
                    {formatDate(u.createdAt, locale)}
                  </td>
                  <td className={`${tdCls} text-right`}>
                    {u.id === me.id ? (
                      <span className="text-xs text-zinc-500">
                        {t.adminUsers.you}{" "}
                      </span>
                    ) : (
                      <div className="inline-flex items-center justify-end gap-2">
                        {" "}
                        {u.role === "author" && (
                          <RevokeAuthorButton userId={u.id} locale={locale} />
                        )}{" "}
                        <DeleteButton url={`/api/users/${u.id}`} />
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <CreateUserForm />
      </div>
    </div>
  );
}

function AdminUsersFallback() {
  return (
    <div className="space-y-6">
      <div className="h-9 w-56 animate-pulse rounded-lg bg-zinc-200/70 md:h-10" />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="h-72 w-full animate-pulse rounded-xl bg-zinc-200/60" />
        <div className="h-72 w-full animate-pulse rounded-xl bg-zinc-200/50" />
      </div>
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<AdminUsersFallback />}>
      <AdminUsersContent />
    </Suspense>
  );
}
