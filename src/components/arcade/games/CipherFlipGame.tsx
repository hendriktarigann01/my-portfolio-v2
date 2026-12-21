"use client";

import { useEffect, useState, useCallback } from "react";
import { Eye, RotateCcw } from "lucide-react";
import { arcadeSound } from "@/lib/arcade/sound";
import { savePersonalBest, getPersonalBest } from "@/lib/arcade/storage";
import { ScoreSubmitBar } from "@/components/arcade/LeaderboardSheet";

type FlipMode = "campaign" | "4x4";

interface CardItem {
  uid: number;
  glyphId: number;
  flipped: boolean;
  matched: boolean;
}

function ArtifactGlyph({ id }: { id: number }) {
  const props = {
    width: 28,
    height: 28,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (id) {
    case 0:
      return (
        <svg {...props}>
          <path d="M12 2L20 12L12 22L4 12Z" />
          <path d="M12 2V22" />
        </svg>
      );
    case 1:
      return (
        <svg {...props}>
          <path d="M12 3L19 6V12C19 16.5 15.8 19.8 12 21C8.2 19.8 5 16.5 5 12V6L12 3Z" />
        </svg>
      );
    case 2:
      return (
        <svg {...props}>
          <path d="M13 2L4 14H12L11 22L20 10H12L13 2Z" />
        </svg>
      );
    case 3:
      return (
        <svg {...props}>
          <path d="M3 18H21L19 7L14.5 12L12 5L9.5 12L5 7L3 18Z" />
        </svg>
      );
    case 4:
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <polygon points="15 9 13 13 9 15 11 11 15 9" />
        </svg>
      );
    case 5:
      return (
        <svg {...props}>
          <circle cx="7.5" cy="15.5" r="4" />
          <path d="M10.5 12.5L20 3M16 7L19 10" />
        </svg>
      );
    case 6:
      return (
        <svg {...props}>
          <path d="M6 3H18M6 21H18M7 3C7 8 12 10 12 12C12 14 7 16 7 21M17 3C17 8 12 10 12 12C12 14 17 16 17 21" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <path d="M19 3L9 13L11 15L21 5V3H19Z" />
          <path d="M7 11L13 17M5 19L9 15" />
        </svg>
      );
  }
}

export default function CipherFlipGame({
  onScoreSaved,
  onModeChange,
}: {
  onScoreSaved?: () => void;
  onModeChange?: (mode: string) => void;
}) {
  const [mode, setMode] = useState<FlipMode>("campaign");
  const [stage, setStage] = useState<1 | 2>(1);
  const [cards, setCards] = useState<CardItem[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [hintUsed, setHintUsed] = useState(false);
  const [moves, setMoves] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [totalScore, setTotalScore] = useState(0);
  const [phase, setPhase] = useState<"playing" | "stageClear" | "won" | "lost">("playing");
  const [isNewBest, setIsNewBest] = useState(false);

  const setupStage = useCallback(
    (nextMode: FlipMode, nextStage: 1 | 2, carryScore = 0) => {
      const pairCount = nextMode === "4x4" ? 8 : 6;
      const stageSeconds = nextMode === "4x4" ? 75 : nextStage === 1 ? 60 : 45;

      const pool: number[] = [];
      for (let i = 0; i < pairCount; i++) pool.push(i, i);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }

      setMode(nextMode);
      setStage(nextStage);
      onModeChange?.(nextMode);
      setCards(
        pool.map((glyphId, uid) => ({
          uid,
          glyphId,
          flipped: true, // Initial 2s memorize preview
          matched: false,
        }))
      );
      setSelected([]);
      setLocked(true);
      setPreviewing(true);
      setHintUsed(false);
      setMoves(0);
      setStreak(0);
      setTimeLeft(stageSeconds);
      setTotalScore(carryScore);
      setPhase("playing");
      setIsNewBest(false);

      setTimeout(() => {
        setCards((prev) => prev.map((c) => ({ ...c, flipped: false })));
        setLocked(false);
        setPreviewing(false);
      }, 1900);
    },
    [onModeChange]
  );

  useEffect(() => {
    setupStage("campaign", 1, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (phase !== "playing" || previewing) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timer);
          setPhase("lost");
          arcadeSound.gameOver();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, previewing]);

  const handleUseHint = () => {
    if (hintUsed || previewing || locked || phase !== "playing") return;
    arcadeSound.lifeline();
    setHintUsed(true);
    setLocked(true);
    setCards((prev) => prev.map((c) => (c.matched ? c : { ...c, flipped: true })));
    setTimeout(() => {
      setCards((prev) =>
        prev.map((c) => (c.matched || selected.includes(c.uid) ? c : { ...c, flipped: false }))
      );
      setLocked(false);
    }, 1400);
  };

  const handleCardTap = (uid: number) => {
    if (locked || previewing || phase !== "playing") return;
    const target = cards[uid];
    if (!target || target.flipped || target.matched) return;

    arcadeSound.flip();
    const updated = cards.map((c) => (c.uid === uid ? { ...c, flipped: true } : c));
    setCards(updated);

    const nextSelected = [...selected, uid];
    setSelected(nextSelected);

    if (nextSelected.length === 2) {
      setLocked(true);
      const nextMoves = moves + 1;
      setMoves(nextMoves);

      const [a, b] = nextSelected;
      if (updated[a].glyphId === updated[b].glyphId) {
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        if (nextStreak >= 2) arcadeSound.combo(nextStreak);
        else arcadeSound.score();

        const matchedBoard = updated.map((c) =>
          c.uid === a || c.uid === b ? { ...c, matched: true } : c
        );
        setCards(matchedBoard);
        setSelected([]);
        setLocked(false);

        if (matchedBoard.every((c) => c.matched)) {
          const stageScore = Math.max(400, 1200 + timeLeft * 25 + nextStreak * 60 - nextMoves * 25);
          const nextTotal = totalScore + stageScore;
          setTotalScore(nextTotal);

          if (mode === "campaign" && stage === 1) {
            setPhase("stageClear");
            arcadeSound.powerup();
          } else {
            setPhase("won");
            const best = savePersonalBest("cipher-flip", mode, nextTotal);
            setIsNewBest(best);
            arcadeSound.win();
            onScoreSaved?.();
          }
        }
      } else {
        setStreak(0);
        setTimeout(() => {
          setCards((prev) =>
            prev.map((c) => (c.uid === a || c.uid === b ? { ...c, flipped: false } : c))
          );
          setSelected([]);
          setLocked(false);
        }, 560);
      }
    }
  };

  const bestScore = getPersonalBest("cipher-flip", mode)?.score ?? 0;

  return (
    <div className="flex-1 min-h-0 w-full max-w-md mx-auto px-4 py-3 flex flex-col justify-between gap-2.5">
      {/* Mode + Hint + Reset */}
      <div className="shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {(
              [
                { id: "campaign", label: "2-Stage" },
                { id: "4x4", label: "4×4" },
              ] as { id: FlipMode; label: string }[]
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  arcadeSound.click();
                  setupStage(m.id, 1, 0);
                }}
                className={`h-9 px-3 rounded-lg text-xs font-medium border transition-colors ${
                  mode === m.id
                    ? "bg-[#18181b] text-[#f4f4f5] border-[#e5a93c]"
                    : "bg-transparent text-[#a1a1aa] border-[#27272a]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={hintUsed || previewing || phase !== "playing"}
              onClick={handleUseHint}
              className="h-9 px-2.5 rounded-lg bg-[#111113] border border-[#27272a] disabled:opacity-40 text-xs text-[#e5a93c] inline-flex items-center gap-1"
            >
              <Eye size={13} />
              <span>Hint</span>
            </button>
            <button
              type="button"
              onClick={() => {
                arcadeSound.click();
                setupStage(mode, 1, 0);
              }}
              className="h-9 px-2.5 rounded-lg bg-[#111113] border border-[#27272a] text-xs text-[#f4f4f5] inline-flex items-center gap-1"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div
          className="grid grid-cols-4 bg-[#111113] border border-[#27272a] rounded-xl px-3 py-2 text-xs"
          style={{ fontFamily: "var(--font-arcade-mono)" }}
        >
          <div>
            <span className="text-[#a1a1aa] block">{mode === "campaign" ? "Stage" : "Grid"}</span>
            <span className="text-[#f4f4f5] font-semibold">
              {mode === "campaign" ? `${stage}/2` : "4×4"}
            </span>
          </div>
          <div className="text-center">
            <span className="text-[#a1a1aa] block">Time</span>
            <span
              className={`font-semibold tabular-nums ${
                timeLeft <= 10 ? "text-red-400" : "text-[#e5a93c]"
              }`}
            >
              {previewing ? "MEM" : `${timeLeft}s`}
            </span>
          </div>
          <div className="text-center">
            <span className="text-[#a1a1aa] block">Moves</span>
            <span className="text-[#f4f4f5] font-semibold tabular-nums">{moves}</span>
          </div>
          <div className="text-right">
            <span className="text-[#a1a1aa] block">Best</span>
            <span className="text-[#f4f4f5] font-semibold tabular-nums">
              {bestScore > 0 ? bestScore.toLocaleString() : "—"}
            </span>
          </div>
        </div>
      </div>

      {/* 3D Card Grid */}
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <div
          className={`w-full grid grid-cols-4 gap-2.5 ${
            mode === "campaign" ? "max-w-[350px]" : "max-w-[375px]"
          }`}
        >
          {cards.map((card) => {
            const revealed = card.flipped || card.matched;
            return (
              <button
                key={card.uid}
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleCardTap(card.uid);
                }}
                aria-label={revealed ? `Glyph ${card.glyphId + 1}` : "Hidden card"}
                className="aspect-square perspective-distant select-none touch-none"
              >
                <div
                  className={`relative w-full h-full transition-transform duration-300 transform-3d ${
                    revealed ? "rotate-y-180" : ""
                  }`}
                >
                  {/* Back */}
                  <div className="absolute inset-0 rounded-xl bg-[#111113] border border-[#27272a] flex items-center justify-center backface-hidden">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#27272a]" />
                  </div>
                  {/* Front */}
                  <div
                    className={`absolute inset-0 rounded-xl border flex items-center justify-center backface-hidden rotate-y-180 ${
                      card.matched
                        ? "bg-[#18181b] border-[#e5a93c] text-[#e5a93c]"
                        : "bg-[#18181b] border-[#f4f4f5] text-[#f4f4f5]"
                    }`}
                  >
                    <ArtifactGlyph id={card.glyphId} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stage 1 Clear Modal */}
      {phase === "stageClear" && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-[#111113] border border-[#e5a93c] rounded-xl p-5 text-center space-y-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#e5a93c]">Stage 1 Cleared</p>
              <p
                className="text-2xl font-bold tabular-nums text-[#f4f4f5] mt-1"
                style={{ fontFamily: "var(--font-arcade-mono)" }}
              >
                {totalScore.toLocaleString()} pts
              </p>
              <p className="text-xs text-[#a1a1aa] mt-1">
                Stage 2 drops timer to 45s. Ready?
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                arcadeSound.click();
                setupStage("campaign", 2, totalScore);
              }}
              className="w-full h-12 rounded-xl bg-[#f4f4f5] text-[#09090b] font-semibold text-sm"
            >
              Start Stage 2
            </button>
          </div>
        </div>
      )}

      {/* Win / Lost Modal */}
      {(phase === "won" || phase === "lost") && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#111113] border border-[#27272a] rounded-xl p-5 text-center space-y-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#a1a1aa]">
                {phase === "won" ? "All Boards Cleared" : "Time Expired"}
              </p>
              <p
                className="text-3xl font-bold tabular-nums text-[#f4f4f5] mt-1"
                style={{ fontFamily: "var(--font-arcade-mono)" }}
              >
                {totalScore.toLocaleString()} pts
              </p>
              {isNewBest && phase === "won" && (
                <p className="text-xs font-medium text-[#e5a93c] mt-1">New Personal Best</p>
              )}
            </div>

            {totalScore > 0 && (
              <ScoreSubmitBar
                gameSlug="cipher-flip"
                mode={mode}
                score={totalScore}
                meta={{ moves, grid: mode }}
              />
            )}

            <button
              type="button"
              onClick={() => {
                arcadeSound.click();
                setupStage(mode, 1, 0);
              }}
              className="w-full h-12 rounded-xl bg-[#f4f4f5] text-[#09090b] font-semibold text-sm inline-flex items-center justify-center gap-2"
            >
              <RotateCcw size={16} />
              <span>Play Again</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
