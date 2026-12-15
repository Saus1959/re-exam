import CategoryForm from "@/components/CategoryForm";
import DeleteButton from "@/components/DeleteButton";
import { getDict } from "@/i18n/server";
import { listCategories } from "@/lib/categories";

export default async function CategoriesPage() {
  const { t } = await getDict();
  const categories = await listCategories();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t.cats.title}</h1>
      {categories.map((c) => (
        <div key={c.id} className="space-y-2">
          <CategoryForm item={c} />
          <DeleteButton url={`/api/categories/${c.id}`} />
        </div>
      ))}
      <CategoryForm />
    </div>
  );
}
