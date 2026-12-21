"use client";

import type { ArcadeAvatarId } from "@/lib/arcade/storage";

interface ArcadeAvatarProps {
  id?: string;
  size?: number;
  className?: string;
}

export function ArcadeAvatar({ id = "visor", size = 28, className = "" }: ArcadeAvatarProps) {
  const avatarId = id as ArcadeAvatarId;

  const renderInner = () => {
    switch (avatarId) {
      case "fox":
        return (
          <>
            <path d="M5 7L9 11L12 9L15 11L19 7V15L12 20L5 15V7Z" stroke="#e5a93c" strokeWidth="1.6" fill="#18181b" />
            <circle cx="9.5" cy="13.5" r="1" fill="#e5a93c" />
            <circle cx="14.5" cy="13.5" r="1" fill="#e5a93c" />
          </>
        );
      case "knight":
        return (
          <>
            <path d="M6 8C6 5 18 5 18 8V15L12 20L6 15V8Z" stroke="#f4f4f5" strokeWidth="1.6" fill="#18181b" />
            <path d="M8 12H16M12 9V16" stroke="#e5a93c" strokeWidth="1.6" strokeLinecap="round" />
          </>
        );
      case "cat":
        return (
          <>
            <path d="M6 6L9.5 9.5H14.5L18 6V15C18 18 15 20 12 20C9 20 6 18 6 15V6Z" stroke="#f4f4f5" strokeWidth="1.6" fill="#18181b" />
            <circle cx="9.5" cy="13.5" r="1.1" fill="#e5a93c" />
            <circle cx="14.5" cy="13.5" r="1.1" fill="#e5a93c" />
          </>
        );
      case "bot":
        return (
          <>
            <rect x="5" y="7" width="14" height="12" rx="3" stroke="#f4f4f5" strokeWidth="1.6" fill="#18181b" />
            <path d="M12 4V7" stroke="#e5a93c" strokeWidth="1.6" strokeLinecap="round" />
            <rect x="8" y="11" width="8" height="3.5" rx="1.5" fill="#e5a93c" />
          </>
        );
      case "ronin":
        return (
          <>
            <path d="M4 11L12 6L20 11H4Z" fill="#e5a93c" />
            <rect x="7" y="11" width="10" height="8" rx="3" stroke="#f4f4f5" strokeWidth="1.5" fill="#18181b" />
            <path d="M9.5 14.5H11M13 14.5H14.5" stroke="#e5a93c" strokeWidth="1.6" strokeLinecap="round" />
          </>
        );
      case "visor":
      default:
        return (
          <>
            <circle cx="12" cy="12" r="8" stroke="#f4f4f5" strokeWidth="1.6" fill="#18181b" />
            <rect x="7" y="9.5" width="10" height="4" rx="2" fill="#e5a93c" />
          </>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {renderInner()}
    </svg>
  );
}
