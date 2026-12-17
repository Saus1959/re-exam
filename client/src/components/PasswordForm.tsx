"use client";

import { useState, type FormEvent } from "react";
import { btnPrimary, cardCls, inputCls } from "@/components/ui";
import { errorText } from "@/i18n";
import { useI18n } from "@/i18n/client";
import { api } from "@/lib/client";

export default function PasswordForm() {
  const { t } = useI18n();
  const [message, setMessage] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const res = await api("/api/profile/password", "PUT", Object.fromEntries(new FormData(form)));
    if (res.ok) form.reset();
    setMessage(res.ok ? t.profile.saved : errorText(t, res.error));
  }

  return (
    <form onSubmit={onSubmit} className={`${cardCls} max-w-md space-y-3`}>
      <input name="current" type="password" required autoComplete="current-password" placeholder={t.profile.current} className={inputCls} />
      <input name="password" type="password" required minLength={8} autoComplete="new-password" placeholder={t.profile.next} className={inputCls} />
      {message && <p role="status" className="text-sm">{message}</p>}
      <button type="submit" className={btnPrimary}>{t.common.save}</button>
    </form>
  );
}
