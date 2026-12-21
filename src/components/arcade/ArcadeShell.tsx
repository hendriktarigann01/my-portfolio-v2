"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  Music,
  Trophy,
  HelpCircle,
  X,
} from "lucide-react";
import { arcadeSound, type BgmTrack } from "@/lib/arcade/sound";

interface ArcadeShellProps {
  title: string;
  controlsHint: string;
  hasLeaderboard?: boolean;
  onOpenLeaderboard?: () => void;
  lockTouch?: boolean;
  bgmTrack?: BgmTrack;
  children: React.ReactNode;
}

export function ArcadeShell({
  title,
  controlsHint,
  hasLeaderboard = false,
  onOpenLeaderboard,
  lockTouch = false,
  bgmTrack,
  children,
}: ArcadeShellProps) {
  const [sfxMuted, setSfxMuted] = useState<boolean>(() => arcadeSound.isMuted());
  const [bgmMuted, setBgmMuted] = useState<boolean>(() => arcadeSound.isBgmMuted());
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    if (bgmTrack) {
      arcadeSound.startBgm(bgmTrack);
    } else {
      arcadeSound.stopBgm();
    }
    return () => {
      arcadeSound.stopBgm();
    };
  }, [bgmTrack]);

  const handleToggleSfx = () => {
    setSfxMuted(arcadeSound.toggleMute());
  };

  const handleToggleBgm = () => {
    arcadeSound.click();
    setBgmMuted(arcadeSound.toggleBgm());
  };

  return (
    <div
      className="flex flex-col h-dvh w-full bg-[#09090b] text-[#f4f4f5] overflow-hidden"
      style={{ fontFamily: "var(--font-body)" }}
    >
      <header className="shrink-0 h-12 px-3 sm:px-5 border-b border-[#27272a] bg-[#09090b] flex items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/lab/arcade"
            onClick={() => arcadeSound.click()}
            className="inline-flex items-center gap-1.5 h-10 px-2.5 -ml-1.5 rounded-lg text-sm font-medium text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-[#18181b] transition-colors shrink-0"
          >
            <ArrowLeft size={16} />
            <span>Arcade</span>
          </Link>
          <span className="text-[#27272a] select-none">/</span>
          <h1
            className="text-sm sm:text-base font-semibold tracking-tight text-[#f4f4f5] truncate"
            style={{ fontFamily: "var(--font-arcade-display)" }}
          >
            {title}
          </h1>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {hasLeaderboard && onOpenLeaderboard && (
            <button
              type="button"
              onClick={() => {
                arcadeSound.click();
                onOpenLeaderboard();
              }}
              aria-label="Open Leaderboard"
              className="inline-flex items-center gap-1.5 h-10 px-2.5 rounded-lg text-xs font-medium text-[#e5a93c] hover:bg-[#18181b] border border-transparent hover:border-[#27272a] transition-colors"
            >
              <Trophy size={15} />
              <span className="hidden sm:inline">Ranks</span>
            </button>
          )}

          {bgmTrack && (
            <button
              type="button"
              onClick={handleToggleBgm}
              aria-label={bgmMuted ? "Unmute music" : "Mute music"}
              title={bgmMuted ? "Music Off" : "Music On"}
              className={`inline-flex items-center justify-center w-9 h-10 rounded-lg hover:bg-[#18181b] transition-colors relative ${
                bgmMuted ? "text-[#52525b]" : "text-[#e5a93c]"
              }`}
            >
              <Music size={16} />
              {bgmMuted && (
                <span className="absolute w-5 h-px bg-[#71717a] rotate-45" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleSfx}
            aria-label={sfxMuted ? "Unmute sound effects" : "Mute sound effects"}
            title={sfxMuted ? "SFX Off" : "SFX On"}
            className="inline-flex items-center justify-center w-9 h-10 rounded-lg text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-[#18181b] transition-colors"
          >
            {sfxMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>

          <button
            type="button"
            onClick={() => {
              arcadeSound.click();
              setShowHelp((v) => !v);
            }}
            aria-label="Controls help"
            className="inline-flex items-center justify-center w-9 h-10 rounded-lg text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-[#18181b] transition-colors"
          >
            <HelpCircle size={17} />
          </button>
        </div>
      </header>

      {showHelp && (
        <div className="shrink-0 bg-[#111113] border-b border-[#27272a] px-4 py-3 flex items-start justify-between gap-3 text-xs sm:text-sm text-[#a1a1aa]">
          <p className="leading-relaxed">
            <span className="text-[#f4f4f5] font-medium">Controls: </span>
            {controlsHint}
          </p>
          <button
            type="button"
            onClick={() => setShowHelp(false)}
            aria-label="Close help"
            className="p-1 text-[#a1a1aa] hover:text-[#f4f4f5]"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div
        className={`flex-1 min-h-0 relative flex flex-col pb-[env(safe-area-inset-bottom)] ${
          lockTouch ? "touch-none select-none overflow-hidden" : "overflow-y-auto"
        }`}
      >
        {children}
      </div>
    </div>
  );
}
