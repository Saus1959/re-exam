"use client";
import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import type { Dict } from "@/i18n/dictionaries/en";
import { useRouter } from "next/navigation";

const CODE_LENGTH = 6;
const DEFAULT_COOLDOWN_SECONDS = 60;

interface ApiResponse {
  ok?: boolean;
  error?: string;
  attemptsLeft?: number;
  retryAfterSeconds?: number;
  resendAfterSeconds?: number;
}

export interface VerifyEmailFormProps {
  email: string;
  /** Словарь переводов (en или az) из твоего i18n */
  t: Dict;
  /** Передавай resendAfterSeconds из /auth/register или 0 при переходе из /auth/login */
  initialCooldownSeconds?: number;
  /** Базовый путь API */
  apiBaseUrl?: string;
  /** Вызывается после 200 OK от /auth/verify-email (cookie сессии уже установлена) */
  onVerified?: () => void;
  /** Возврат к форме регистрации или входа */
  onBack?: () => void;
}

type ErrorState =
  | { key: "invalid_code"; attemptsLeft?: number }
  | { key: "too_many_attempts" }
  | { key: "invalid_or_expired_code" }
  | { key: "email_already_verified" }
  | { key: "invalid_code_format" }
  | { key: "invalid_input" }
  | { key: "resend_cooldown"; seconds: number }
  | { key: "email_send_failed" }
  | { key: "generic" }
  | { key: "network" };

const createEmptyDigits = (): string[] =>
  Array.from({ length: CODE_LENGTH }, () => "");

function format(
  template: string,
  vars: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in vars ? String(vars[key]) : `{${key}}`,
  );
}

function resolveErrorMessage(t: Dict, error: ErrorState): string {
  switch (error.key) {
    case "invalid_code":
      return typeof error.attemptsLeft === "number"
        ? format(t.verifyEmail.attemptsLeft, { n: error.attemptsLeft })
        : t.errors.invalid_code;
    case "too_many_attempts":
      return t.errors.too_many_attempts;
    case "invalid_or_expired_code":
      return t.errors.invalid_or_expired_code;
    case "email_already_verified":
      return t.errors.email_already_verified;
    case "invalid_code_format":
      return t.verifyEmail.invalidCodeFormat;
    case "invalid_input":
      return t.errors.invalid_input;
    case "resend_cooldown":
      return format(t.verifyEmail.resendCooldown, { n: error.seconds });
    case "email_send_failed":
      return t.errors.email_send_failed;
    case "network":
      return t.errors.network;
    case "generic":
      return t.errors.generic;
  }
}

export function VerifyEmailForm({
  email,
  t,
  initialCooldownSeconds = DEFAULT_COOLDOWN_SECONDS,
  apiBaseUrl = "/api",
  onVerified,
  onBack,
}: VerifyEmailFormProps) {
  const [digits, setDigits] = useState<string[]>(createEmptyDigits);
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);
  const [cooldown, setCooldown] = useState(initialCooldownSeconds);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<ErrorState | null>(null);
  const [codeResent, setCodeResent] = useState(false);

  const router = useRouter();

  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const baseUrl = apiBaseUrl.replace(/\/$/, "");
  const code = digits.join("");
  const isLocked = attemptsLeft === 0;
  const isCodeComplete = /^\d{6}$/.test(code);

  const [subtitleBefore = "", subtitleAfter = ""] =
    t.verifyEmail.subtitle.split("{email}");

  // Автофокус на первую ячейку при открытии формы
  useEffect(() => {
    inputsRef.current[0]?.focus();
  }, []);

  // Таймер обратного отсчёта для повторной отправки
  useEffect(() => {
    if (cooldown <= 0) return;

    const timerId = window.setTimeout(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearTimeout(timerId);
  }, [cooldown]);

  const fillFrom = (rawDigits: string, startIndex: number) => {
    const slice = rawDigits.slice(0, CODE_LENGTH - startIndex);

    setDigits((prev) => {
      const next = [...prev];
      for (let i = 0; i < slice.length; i += 1) {
        const ch = slice[i];
        if (ch !== undefined) {
          next[startIndex + i] = ch;
        }
      }
      return next;
    });

    const nextFocus = Math.min(startIndex + slice.length, CODE_LENGTH - 1);
    inputsRef.current[nextFocus]?.focus();
    if (error) setError(null);
  };

  const resetCodeInputs = () => {
    setDigits(createEmptyDigits());
    window.setTimeout(() => {
      inputsRef.current[0]?.focus();
    }, 0);
  };

  const handleChange = (index: number, rawValue: string) => {
    if (rawValue === "") {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      if (error) setError(null);
      return;
    }

    const cleaned = rawValue.replace(/\D/g, "");
    if (!cleaned) return;

    // Если курсор оказался рядом с уже введённой цифрой — заменяем её новой
    if (digits[index] && cleaned.length === 2) {
      const newDigit = cleaned[0] === digits[index] ? cleaned[1] : cleaned[0];
      if (newDigit === undefined) return;

      setDigits((prev) => {
        const next = [...prev];
        next[index] = newDigit;
        return next;
      });
      if (index < CODE_LENGTH - 1) {
        inputsRef.current[index + 1]?.focus();
      }
      if (error) setError(null);
      return;
    }

    if (cleaned.length === 1) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = cleaned;
        return next;
      });
      if (index < CODE_LENGTH - 1) {
        inputsRef.current[index + 1]?.focus();
      }
      if (error) setError(null);
      return;
    }

    // Автозаполнение всего кода целиком (например, на мобильных устройствах)
    fillFrom(cleaned, cleaned.length >= CODE_LENGTH ? 0 : index);
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      e.preventDefault();
      setDigits((prev) => {
        const next = [...prev];
        next[index - 1] = "";
        return next;
      });
      inputsRef.current[index - 1]?.focus();
      return;
    }

    if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputsRef.current[index - 1]?.focus();
      return;
    }

    if (e.key === "ArrowRight" && index < CODE_LENGTH - 1) {
      e.preventDefault();
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handlePaste = (index: number, e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "");
    if (!pasted) return;

    fillFrom(pasted, pasted.length >= CODE_LENGTH ? 0 : index);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isCodeComplete || isSubmitting || isLocked) return;

    setIsSubmitting(true);
    setError(null);
    setCodeResent(false);

    try {
      const res = await fetch(`${baseUrl}/auth/verify-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, code }),
      });

      const data = (await res.json().catch(() => ({}))) as ApiResponse;

      if (res.ok) {
        if (onVerified) {
          onVerified();
        } else {
          router.replace("/");
          router.refresh();
        }
        return;
      }

      switch (data.error) {
        case "invalid_code":
          if (typeof data.attemptsLeft === "number") {
            setAttemptsLeft(data.attemptsLeft);
            setError({
              key: "invalid_code",
              attemptsLeft: data.attemptsLeft,
            });
          } else {
            setError({ key: "invalid_code" });
          }
          resetCodeInputs();
          break;

        case "too_many_attempts":
          setAttemptsLeft(0);
          setError({ key: "too_many_attempts" });
          break;

        case "invalid_or_expired_code":
          setError({ key: "invalid_or_expired_code" });
          break;

        case "email_already_verified":
          setError({ key: "email_already_verified" });
          break;

        case "invalid_input":
          setError({ key: "invalid_code_format" });
          break;

        default:
          setError({ key: "generic" });
      }
    } catch {
      setError({ key: "network" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || isResending) return;

    setIsResending(true);
    setError(null);
    setCodeResent(false);

    try {
      const res = await fetch(`${baseUrl}/auth/resend-code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email }),
      });

      const data = (await res.json().catch(() => ({}))) as ApiResponse;

      if (res.ok) {
        setAttemptsLeft(null);
        setCooldown(
          typeof data.resendAfterSeconds === "number"
            ? data.resendAfterSeconds
            : DEFAULT_COOLDOWN_SECONDS,
        );
        setCodeResent(true);
        resetCodeInputs();
        return;
      }

      if (data.error === "resend_cooldown") {
        const seconds =
          typeof data.retryAfterSeconds === "number"
            ? data.retryAfterSeconds
            : DEFAULT_COOLDOWN_SECONDS;
        setCooldown(seconds);
        setError({ key: "resend_cooldown", seconds });
        return;
      }

      if (data.error === "email_send_failed") {
        setError({ key: "email_send_failed" });
        return;
      }

      if (data.error === "invalid_input") {
        setError({ key: "invalid_input" });
        return;
      }

      setError({ key: "generic" });
    } catch {
      setError({ key: "network" });
    } finally {
      setIsResending(false);
    }
  };

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      router.push("/login");
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto w-full min-w-0 max-w-sm rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-6 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <h2 className="break-words text-lg font-semibold leading-snug text-zinc-900 sm:text-xl dark:text-zinc-100">
        {t.verifyEmail.title}
      </h2>
      <p className="mt-1.5 break-words text-sm text-zinc-600 dark:text-zinc-400">
        {subtitleBefore}
        <span className="break-all font-medium text-zinc-900 dark:text-zinc-100">
          {email}
        </span>
        {subtitleAfter}
      </p>

      <div className="mt-5 grid grid-cols-6 gap-1.5 sm:mt-6 sm:gap-2">
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              inputsRef.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            aria-label={format(t.verifyEmail.digitLabel, {
              current: index + 1,
              total: CODE_LENGTH,
            })}
            value={digit}
            disabled={isSubmitting || isLocked}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={(e) => handlePaste(index, e)}
            onFocus={(e) => e.currentTarget.select()}
            className="h-11 w-full min-w-0 rounded-lg border border-zinc-300 bg-white p-0 text-center text-base font-semibold text-zinc-900 outline-none transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/15 disabled:cursor-not-allowed disabled:opacity-50 sm:h-14 sm:text-lg dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-100 dark:focus:ring-zinc-100/15"
          />
        ))}
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 break-words rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300"
        >
          {resolveErrorMessage(t, error)}
        </p>
      )}

      {codeResent && (
        <p
          aria-live="polite"
          className="mt-4 break-words rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          {t.verifyEmail.resent}
        </p>
      )}

      <button
        type="submit"
        disabled={!isCodeComplete || isSubmitting || isLocked}
        className="mt-5 w-full rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
      >
        {isSubmitting ? t.verifyEmail.submitting : t.verifyEmail.submit}
      </button>

      <div className="mt-4 flex flex-col items-center gap-2 text-sm">
        <button
          type="button"
          onClick={handleResend}
          disabled={cooldown > 0 || isResending}
          className="text-center font-medium text-zinc-700 underline-offset-4 transition hover:underline disabled:cursor-not-allowed disabled:text-zinc-400 disabled:no-underline dark:text-zinc-300 dark:disabled:text-zinc-500"
        >
          {isResending
            ? t.verifyEmail.resending
            : cooldown > 0
              ? format(t.verifyEmail.resendIn, { n: cooldown })
              : t.verifyEmail.resend}
        </button>

        {onBack && (
          <button
            type="button"
            onClick={handleBack}
            className="text-center text-zinc-500 underline-offset-4 transition hover:text-zinc-800 hover:underline dark:text-zinc-400 dark:hover:text-zinc-200"
          >
            {t.verifyEmail.back}
          </button>
        )}
      </div>
    </form>
  );
}
