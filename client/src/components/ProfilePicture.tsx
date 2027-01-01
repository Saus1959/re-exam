"use client";

import { User } from "lucide-react";
import { useState } from "react";
import { useAvatarStore } from "@/store/useAvatarStore";

interface ProfilePictureProps {
  userId: string;
  name: string;
  initials: string;
  serverPicture?: string | null;
  className?: string;
  iconSize?: number;
}

export default function ProfilePicture({
  userId,
  name,
  initials,
  serverPicture = null,
  className = "",
  iconSize = 12,
}: ProfilePictureProps) {
  const storeUserId = useAvatarStore((s) => s.userId);
  const profilePictureUrl = useAvatarStore((s) => s.profilePictureUrl);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const src =
    storeUserId === userId && profilePictureUrl !== undefined
      ? profilePictureUrl
      : serverPicture;

  const displaySrc = src && failedSrc !== src ? src : null;

  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden bg-zinc-900 font-mono font-bold text-emerald-400 dark:bg-zinc-800 ${className}`}
    >
      {displaySrc ? (
        <img
          src={displaySrc}
          alt={name}
          onError={() => setFailedSrc(displaySrc)}
          className="size-full object-cover"
        />
      ) : (
        initials || <User size={iconSize} />
      )}
    </span>
  );
}
