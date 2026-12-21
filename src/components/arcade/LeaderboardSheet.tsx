"use client";

import { useEffect, useState, useCallback } from "react";
import { X, Trophy, WifiOff, Check, Crown } from "lucide-react";
import type { ArcadeModeOption } from "@/lib/arcade/games";
import type { ArcadeScoreRecord } from "@/lib/arcade/supabase";
import {
  getPersonalBest,
  getPlayerAvatar,
  getPlayerName,
  setPlayerName,
} from "@/lib/arcade/storage";
import { ArcadeAvatar } from "@/components/arcade/ArcadeAvatar";

interface LeaderboardSheetProps {
  open: boolean;
  onClose: () => void;
  gameSlug: string;
  gameTitle: string;
  modes: ArcadeModeOption[];
  activeMode: string;
  scoreUnit?: string;
}

export function LeaderboardSheet({
  open,
  onClose,
  gameSlug,
  gameTitle,
  modes,
  activeMode,
  scoreUnit = "pts",
}: LeaderboardSheetProps) {
  const [selectedMode, setSelectedMode] = useState(activeMode);
  const [scores, setScores] = useState<ArcadeScoreRecord[]>([]);
  const [online, setOnline] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setSelectedMode(activeMode);
  }, [activeMode]);

  const loadScores = useCallback(async () => {
    if (!open) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/arcade/scores?game=${encodeURIComponent(gameSlug)}&mode=${encodeURIComponent(
          selectedMode
        )}&limit=10`,
        { cache: "no-store" }
      );
      const data = (await res.json()) as {
        scores?: ArcadeScoreRecord[];
        online?: boolean;
      };
      setScores(Array.isArray(data.scores) ? data.scores : []);
      setOnline(Boolean(data.online));
    } catch {
      setScores([]);
      setOnline(false);
    } finally {
      setLoading(false);
    }
  }, [open, gameSlug, selectedMode]);

  useEffect(() => {
    void loadScores();
  }, [loadScores]);

  if (!open) return null;

  const personalBest = getPersonalBest(gameSlug, selectedMode);
  const top3 = scores.slice(0, 3);
  const rest = scores.slice(3);

  const renderPodiumSlot = (row: ArcadeScoreRecord | undefined, rank: 1 | 2 | 3) => {
    if (!row) {
      return (
        <div
          key={rank}
          className={`flex flex-col items-center justify-end p-2.5 rounded-xl border border-dashed border-[#27272a] bg-[#09090b]/40 ${
            rank === 1 ? "h-32" : rank === 2 ? "h-28" : "h-24"
          }`}
        >
          <span
            className="text-[11px] text-[#52525b]"
            style={{ fontFamily: "var(--font-arcade-mono)" }}
          >
            #{rank}
          </span>
        </div>
      );
    }

    const avatarId =
      typeof row.meta?.avatar === "string" ? row.meta.avatar : "visor";
    const isFirst = rank === 1;

    return (
      <div
        key={row.id}
        className={`flex flex-col items-center justify-between p-2.5 rounded-xl border text-center ${
          isFirst
            ? "h-32 bg-[#18181b] border-[#e5a93c]"
            : rank === 2
            ? "h-28 bg-[#111113] border-[#3f3f46]"
            : "h-24 bg-[#111113] border-[#27272a]"
        }`}
      >
        <div className="flex items-center gap-1">
          {isFirst && <Crown size={12} className="text-[#e5a93c]" />}
          <span
            className={`text-[11px] font-semibold ${
              isFirst ? "text-[#e5a93c]" : "text-[#a1a1aa]"
            }`}
            style={{ fontFamily: "var(--font-arcade-mono)" }}
          >
            #{rank}
          </span>
        </div>

        <ArcadeAvatar id={avatarId} size={isFirst ? 30 : 24} />

        <div className="w-full min-w-0">
          <p className="text-xs font-semibold text-[#f4f4f5] truncate">
            {row.player_name}
          </p>
          <p
            className={`text-[11px] tabular-nums ${
              isFirst ? "text-[#e5a93c]" : "text-[#a1a1aa]"
            }`}
            style={{ fontFamily: "var(--font-arcade-mono)" }}
          >
            {row.score.toLocaleString()}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center sm:p-4">
      <div className="w-full sm:max-w-md bg-[#111113] border-t sm:border border-[#27272a] rounded-t-2xl sm:rounded-xl max-h-[88dvh] flex flex-col overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#27272a] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy size={16} className="text-[#e5a93c]" />
            <h2
              className="text-base font-semibold text-[#f4f4f5]"
              style={{ fontFamily: "var(--font-arcade-display)" }}
            >
              {gameTitle} Hall of Fame
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close leaderboard"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-[#18181b]"
          >
            <X size={18} />
          </button>
        </div>

        {modes.length > 1 && (
          <div className="px-4 pt-3 flex gap-1.5 overflow-x-auto no-scrollbar">
            {modes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMode(m.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors ${
                  selectedMode === m.id
                    ? "bg-[#18181b] text-[#f4f4f5] border-[#e5a93c]"
                    : "bg-transparent text-[#a1a1aa] border-[#27272a] hover:text-[#f4f4f5]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}

        <div className="px-4 py-3 border-b border-[#27272a] flex items-center justify-between text-xs">
          <span className="text-[#a1a1aa]">Your Local Best</span>
          <span
            className="text-[#e5a93c] font-semibold tabular-nums"
            style={{ fontFamily: "var(--font-arcade-mono)" }}
          >
            {personalBest ? `${personalBest.score.toLocaleString()} ${scoreUnit}` : "—"}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          {loading ? (
            <div className="py-10 text-center text-sm text-[#a1a1aa]">Loading ranks...</div>
          ) : !online ? (
            <div className="py-8 text-center space-y-2">
              <WifiOff size={20} className="mx-auto text-[#a1a1aa]" />
              <p className="text-sm text-[#f4f4f5]">Global leaderboard offline</p>
              <p className="text-xs text-[#a1a1aa] max-w-xs mx-auto">
                Your personal best is still saved locally on this device.
              </p>
            </div>
          ) : scores.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#a1a1aa]">
              No global scores yet. Be the first to claim #1.
            </div>
          ) : (
            <>
              {/* Podium: 2nd left, 1st center, 3rd right */}
              <div className="grid grid-cols-3 gap-2 items-end pt-1">
                {renderPodiumSlot(top3[1], 2)}
                {renderPodiumSlot(top3[0], 1)}
                {renderPodiumSlot(top3[2], 3)}
              </div>

              {rest.length > 0 && (
                <div className="divide-y divide-[#27272a] border-t border-[#27272a]">
                  {rest.map((row, idx) => {
                    const avatarId =
                      typeof row.meta?.avatar === "string" ? row.meta.avatar : "visor";
                    return (
                      <div
                        key={row.id}
                        className="py-2.5 flex items-center justify-between gap-3 text-sm"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-6 text-xs tabular-nums text-[#a1a1aa]"
                            style={{ fontFamily: "var(--font-arcade-mono)" }}
                          >
                            #{idx + 4}
                          </span>
                          <ArcadeAvatar id={avatarId} size={22} />
                          <span className="text-[#f4f4f5] truncate font-medium">
                            {row.player_name}
                          </span>
                        </div>
                        <span
                          className="text-[#f4f4f5] tabular-nums shrink-0 font-medium"
                          style={{ fontFamily: "var(--font-arcade-mono)" }}
                        >
                          {row.score.toLocaleString()} {scoreUnit}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface ScoreSubmitBarProps {
  gameSlug: string;
  mode: string;
  score: number;
  durationMs?: number;
  meta?: Record<string, unknown>;
}

export function ScoreSubmitBar({
  gameSlug,
  mode,
  score,
  durationMs,
  meta,
}: ScoreSubmitBarProps) {
  const [name, setName] = useState(() => getPlayerName());
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<"idle" | "saved" | "offline" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setErrorMsg("Name must be 2-20 characters.");
      setStatus("error");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");
    setPlayerName(trimmed);

    try {
      const res = await fetch("/api/arcade/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          game_slug: gameSlug,
          mode,
          player_name: trimmed,
          score,
          duration_ms: durationMs,
          meta: {
            ...(meta ?? {}),
            avatar: getPlayerAvatar(),
          },
        }),
      });

      const data = (await res.json()) as {
        saved?: boolean;
        offline?: boolean;
        error?: string;
      };

      if (!res.ok) {
        setErrorMsg(data.error || "Could not submit score.");
        setStatus("error");
        return;
      }

      setStatus(data.saved ? "saved" : "offline");
    } catch {
      setStatus("offline");
    } finally {
      setSubmitting(false);
    }
  };

  if (status === "saved") {
    return (
      <div className="w-full py-2.5 px-3 rounded-lg bg-[#18181b] border border-[#27272a] flex items-center justify-center gap-2 text-xs text-[#e5a93c]">
        <Check size={15} />
        <span>Score submitted to global leaderboard</span>
      </div>
    );
  }

  if (status === "offline") {
    return (
      <div className="w-full py-2.5 px-3 rounded-lg bg-[#18181b] border border-[#27272a] text-center text-xs text-[#a1a1aa]">
        Saved locally on device (global leaderboard offline).
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-2">
      <div className="flex gap-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={20}
          placeholder="Your nickname (2-20 chars)"
          className="flex-1 min-w-0 h-11 px-3 rounded-lg bg-[#09090b] border border-[#27272a] focus:border-[#e5a93c] outline-none text-sm text-[#f4f4f5] placeholder:text-[#71717a]"
        />
        <button
          type="submit"
          disabled={submitting || score <= 0}
          className="h-11 px-4 rounded-lg bg-[#e5a93c] text-[#09090b] font-semibold text-sm disabled:opacity-50 shrink-0"
        >
          {submitting ? "Saving..." : "Submit"}
        </button>
      </div>
      {status === "error" && errorMsg && (
        <p className="text-xs text-red-400">{errorMsg}</p>
      )}
    </form>
  );
}
