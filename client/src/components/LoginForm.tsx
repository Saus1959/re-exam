"use client";

import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { btnPrimary, inputCls } from "@/components/ui";
import { errorText } from "@/i18n";
import { useI18n } from "@/i18n/client";
import { api } from "@/lib/client";

export default function LoginForm({ signup = false }: { signup?: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const submittedEmail =
      typeof data.email === "string" ? data.email.trim().toLowerCase() : "";

    setError(null);
    setLoading(true);

    const res = await api(
      signup ? "/api/auth/register" : "/api/auth/login",
      "POST",
      data,
    );
    setLoading(false);

    if (!res.ok) {
      if (!signup && res.error === "email_is_not_verified") {
        const params = new URLSearchParams({
          email: submittedEmail,
          cooldown: "0",
        });
        router.push(`/verify-email?${params.toString()}`);
        return;
      }

      setError(errorText(t, res.error));
      return;
    }

    if (signup) {
      // Если api() возвращает тело ответа в res.data, можно взять оттуда:
      // res.data.email и res.data.resendAfterSeconds ?? 60
      const params = new URLSearchParams({
        email: submittedEmail,
        cooldown: "60",
      });
      router.push(`/verify-email?${params.toString()}`);
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-brand">
          {signup ? "// auth.register()" : "// auth.login()"}
        </p>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {signup ? t.signup.title : t.login.title}
        </h1>
        <p className="text-sm text-zinc-500">
          {signup ? t.signup.subtitle : t.login.subtitle}
        </p>
      </div>

      <div className="space-y-3.5">
        {signup && (
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-zinc-600">
              {t.common.name}
            </span>
            <div className="relative">
              <User
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
              />
              <input
                name="name"
                required
                minLength={2}
                maxLength={80}
                autoComplete="name"
                placeholder={t.signup.name}
                className={`${inputCls} pl-10`}
              />
            </div>
          </label>
        )}

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-zinc-600">
            {t.common.email}
          </span>
          <div className="relative">
            <Mail
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="name@domain.com"
              className={`${inputCls} pl-10`}
            />
          </div>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-zinc-600">
            {t.login.password}
          </span>
          <div className="relative">
            <Lock
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              name="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete={signup ? "new-password" : "current-password"}
              minLength={signup ? 8 : undefined}
              placeholder={signup ? t.signup.password : "••••••••"}
              className={`${inputCls} pl-10 pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={
                showPassword ? t.login.hidePassword : t.login.showPassword
              }
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-400 transition hover:text-navy"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </label>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-600">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className={`${btnPrimary} w-full py-3`}
      >
        <span>
          {loading
            ? t.common.loading
            : signup
              ? t.signup.submit
              : t.login.submit}
        </span>
        {!loading && <ArrowRight size={16} />}
      </button>

      <div className="border-t border-zinc-200 pt-4 text-center text-sm text-zinc-500">
        <Link
          href={signup ? "/login" : "/signup"}
          className="font-semibold text-brand hover:underline"
        >
          {signup ? t.signup.have : t.login.create}
        </Link>
      </div>
    </form>
  );
}
