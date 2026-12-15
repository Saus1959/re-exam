import CategoryForm from "@/components/CategoryForm";
import DeleteButton from "@/components/DeleteButton";
import { getDict } from "@/i18n/server";
import { listCategories } from "@/lib/categories";

export default async function CategoriesPage() {
  const { t } = await getDict();
  const categories = await listCategories();

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-5">
        <p className="font-mono text-xs font-semibold text-brand">
          // admin.categories()
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          {t.cats.title}
        </h1>
      </div>

      <div className="space-y-4">
        <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-500">
          + {t.common.create}
        </h2>
        <CategoryForm />
      </div>

      <div className="space-y-4">
        {categories.map((c) => (
          <div
            key={c.id}
            className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50/50 p-3"
          >
            <div className="flex items-center justify-between px-1">
              <span className="font-mono text-xs font-semibold text-zinc-500">
                #{c.slug}
              </span>
              <DeleteButton url={`/api/categories/${c.id}`} />
            </div>
            <CategoryForm item={c} />
          </div>
        ))}
      </div>
    </div>
  );
}
