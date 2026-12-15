"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { btnPrimary, cardCls, inputCls } from "@/components/ui";
import { errorText } from "@/i18n";
import { useI18n } from "@/i18n/client";
import { api } from "@/lib/client";
import type { CategoryInput } from "@/types";

export default function CategoryForm({ item }: { item?: CategoryInput & { id: string } }) {
  const { t } = useI18n();
  const router = useRouter();
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const res = await api(item ? `/api/categories/${item.id}` : "/api/categories", item ? "PUT" : "POST", Object.fromEntries(new FormData(form)));
    setError(res.ok ? "" : errorText(t, res.error));
    if (!res.ok) return;
    if (!item) form.reset();
    router.refresh();
  }

  const fields = [
    ["slug", "slug", item?.slug],
    ["nameAz", `${t.common.name} (AZ)`, item?.name.az],
    ["nameEn", `${t.common.name} (EN)`, item?.name.en],
    ["descAz", `${t.editor.description} (AZ)`, item?.description.az],
    ["descEn", `${t.editor.description} (EN)`, item?.description.en],
    ["order", t.cats.order, item?.order],
  ] as const;

  return (
    <form onSubmit={onSubmit} className={`${cardCls} grid gap-2 sm:grid-cols-2`}>
      {fields.map(([name, label, value]) => (
        <input key={name} name={name} placeholder={label} aria-label={label} defaultValue={value} className={inputCls} />
      ))}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="submit" className={btnPrimary}>{item ? t.common.save : t.common.create}</button>
    </form>
  );
}
