"use client";

import { Mail, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import FileInput from "@/components/FileInput";
import ProfilePicture from "@/components/ProfilePicture";
import { cardCls, pillCls } from "@/components/ui";
import { useAvatarStore } from "@/store/useAvatarStore";
import type { Locale } from "@/types";

interface ProfileCardProps {
  userId: string;
  name: string;
  email: string;
  initials: string;
  roleLabel: string;
  initialPicture?: string | null;
  locale: Locale;
}

const COPY = {
  en: {
    change: "Change profile picture",
    uploading: "Uploading...",
    remove: "Remove",
    genericError: "Something went wrong. Please try again.",
    removeError: "Could not remove profile picture.",
  },
  az: {
    change: "Profil şəklini dəyiş",
    uploading: "Yüklənir...",
    remove: "Sil",
    genericError: "Xəta baş verdi. Yenidən cəhd edin.",
    removeError: "Profil şəkli silinə bilmədi.",
  },
};

const ERRORS: Record<string, { en: string; az: string }> = {
  AVATAR_TOO_LARGE: {
    en: "Image must be 3 MB or smaller.",
    az: "Şəkil 3 MB və ya daha kiçik olmalıdır.",
  },
  INVALID_FILE_TYPE: {
    en: "Only JPG, PNG, and WebP images are allowed.",
    az: "Yalnız JPG, PNG və WebP formatları qəbul olunur.",
  },
  INVALID_IMAGE: {
    en: "Could not read this image file.",
    az: "Bu şəkil faylı oxuna bilmədi.",
  },
  UPLOAD_FAILED: {
    en: "Upload failed. Please try again.",
    az: "Yükləmə uğursuz oldu. Yenidən cəhd edin.",
  },
};

export default function ProfileCard({
  userId,
  name,
  email,
  initials,
  roleLabel,
  initialPicture = null,
  locale,
}: ProfileCardProps) {
  const router = useRouter();
  const copy = COPY[locale];

  const storeUserId = useAvatarStore((s) => s.userId);
  const profilePictureUrl = useAvatarStore((s) => s.profilePictureUrl);
  const setProfilePicture = useAvatarStore((s) => s.setProfilePicture);

  const picture =
    storeUserId === userId && profilePictureUrl !== undefined
      ? profilePictureUrl
      : initialPicture;

  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inputKey, setInputKey] = useState(0);

  async function handleFile(file: File | null) {
    if (!file) return;

    setError(null);
    setPending(true);

    try {
      const formData = new FormData();
      formData.append("avatar", file);

      const res = await fetch("/api/profile/avatar", {
        method: "POST",
        body: formData,
      });

      const data = (await res.json().catch(() => null)) as {
        profilePicture?: string | null;
        error?: string;
      } | null;

      if (!res.ok || !data?.profilePicture) {
        const mapped = data?.error ? ERRORS[data.error] : undefined;
        setError(mapped ? mapped[locale] : copy.genericError);
        return;
      }

      setProfilePicture(userId, data.profilePicture);
      router.refresh();
    } catch {
      setError(copy.genericError);
    } finally {
      setPending(false);
      setInputKey((k) => k + 1);
    }
  }

  async function handleRemove() {
    setError(null);
    setPending(true);

    try {
      const res = await fetch("/api/profile/avatar", { method: "DELETE" });
      if (!res.ok) {
        setError(copy.removeError);
        return;
      }

      setProfilePicture(userId, null);
      router.refresh();
    } catch {
      setError(copy.removeError);
    } finally {
      setPending(false);
      setInputKey((k) => k + 1);
    }
  }

  return (
    <section className={`${cardCls} h-fit space-y-4`}>
      <div className="flex items-center gap-3.5">
        <ProfilePicture
          userId={userId}
          name={name}
          initials={initials}
          serverPicture={initialPicture}
          className="size-12 rounded-xl border border-zinc-300 text-base dark:border-zinc-700"
          iconSize={18}
        />
        <div className="min-w-0">
          <p className="truncate font-bold">{name}</p>
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-zinc-500">
            <Mail size={12} className="shrink-0" />
            <span className="truncate">{email}</span>
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 border-t border-zinc-100 pt-3">
        <span className={pillCls}>
          <ShieldCheck size={13} className="text-brand" />
          {roleLabel}
        </span>

        <FileInput
          key={inputKey}
          name="avatar"
          accept="image/jpeg,image/png,image/webp"
          locale={locale}
          disabled={pending}
          label={pending ? copy.uploading : copy.change}
          onChange={handleFile}
        />

        {picture && (
          <button
            type="button"
            disabled={pending}
            onClick={handleRemove}
            className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-semibold text-zinc-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
          >
            {copy.remove}
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}
