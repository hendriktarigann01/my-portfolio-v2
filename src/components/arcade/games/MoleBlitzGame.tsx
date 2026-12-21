"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import gsap from "gsap";
import { Play, RotateCcw, Zap, Clock } from "lucide-react";
import { arcadeSound } from "@/lib/arcade/sound";
import { savePersonalBest, getPersonalBest } from "@/lib/arcade/storage";
import { ScoreSubmitBar } from "@/components/arcade/LeaderboardSheet";
import { CountdownOverlay } from "@/components/arcade/CountdownOverlay";

type SlotKind = "empty" | "critter" | "golden" | "freeze" | "bomb";

interface HoleSlot {
  kind: SlotKind;
  whacked: boolean;
  popupText?: string;
  popupColor?: string;
}

const ROUND_SECONDS = 45;

function SlotSprite({ kind }: { kind: SlotKind }) {
  if (kind === "bomb") {
    return (
      <svg width="46" height="46" viewBox="0 0 48 48" fill="none">
        <circle cx="24" cy="26" r="14" fill="#18181b" stroke="#ef4444" strokeWidth="2.5" />
        <path d="M24 8V12M12 14L15 17M36 14L33 17" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M19 23L29 31M29 23L19 31" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === "freeze") {
    return (
      <div className="flex flex-col items-center gap-0.5 text-sky-400">
        <Clock size={28} />
        <span
          className="text-[11px] font-bold"
          style={{ fontFamily: "var(--font-arcade-mono)" }}
        >
          +5s
        </span>
      </div>
    );
  }

  const isGold = kind === "golden";
  return (
    <svg width="50" height="50" viewBox="0 0 52 52" fill="none">
      <circle cx="15" cy="14" r="5" fill={isGold ? "#e5a93c" : "#3f3f46"} />
      <circle cx="37" cy="14" r="5" fill={isGold ? "#e5a93c" : "#3f3f46"} />
      <rect
        x="10"
        y="12"
        width="32"
        height="32"
        rx="14"
        fill={isGold ? "#e5a93c" : "#27272a"}
        stroke={isGold ? "#fde68a" : "#71717a"}
        strokeWidth="2"
      />
      <rect x="15" y="20" width="22" height="10" rx="5" fill="#09090b" />
      <circle cx="21" cy="25" r="2.2" fill={isGold ? "#fde68a" : "#e5a93c"} />
      <circle cx="31" cy="25" r="2.2" fill={isGold ? "#fde68a" : "#e5a93c"} />
    </svg>
  );
}

export default function MoleBlitzGame({
  onScoreSaved,
}: {
  onScoreSaved?: () => void;
}) {
  const [phase, setPhase] = useState<"ready" | "countdown" | "playing" | "done">("ready");
  const [slots, setSlots] = useState<HoleSlot[]>(() =>
    Array.from({ length: 9 }, () => ({ kind: "empty", whacked: false }))
  );
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [combo, setCombo] = useState(0);
  const [hits, setHits] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const gridRef = useRef<HTMLDivElement | null>(null);
  const scoreRef = useRef(0);
  const timeRef = useRef(ROUND_SECONDS);

  const startCountdown = useCallback(() => {
    arcadeSound.click();
    scoreRef.current = 0;
    timeRef.current = ROUND_SECONDS;
    setScore(0);
    setTimeLeft(ROUND_SECONDS);
    setCombo(0);
    setHits(0);
    setIsNewBest(false);
    setSlots(Array.from({ length: 9 }, () => ({ kind: "empty", whacked: false })));
    setPhase("countdown");
  }, []);

  useEffect(() => {
    if (phase !== "playing") return;

    const countdown = setInterval(() => {
      timeRef.current -= 1;
      setTimeLeft(timeRef.current);
      if (timeRef.current <= 0) {
        clearInterval(countdown);
        setPhase("done");
        const best = savePersonalBest("mole-blitz", "default", scoreRef.current);
        setIsNewBest(best);
        arcadeSound.win();
        onScoreSaved?.();
      }
    }, 1000);

    return () => clearInterval(countdown);
  }, [phase, onScoreSaved]);

  useEffect(() => {
    if (phase !== "playing") return;

    let spawnTimeout: ReturnType<typeof setTimeout>;
    const spawnWave = () => {
      const elapsed = ROUND_SECONDS - Math.min(ROUND_SECONDS, timeRef.current);
      const stayMs = Math.max(440, 880 - elapsed * 8);
      const count = elapsed > 28 ? (Math.random() < 0.55 ? 3 : 2) : elapsed > 12 && Math.random() < 0.5 ? 2 : 1;

      const indices = new Set<number>();
      while (indices.size < count) {
        indices.add(Math.floor(Math.random() * 9));
      }

      setSlots(() =>
        Array.from({ length: 9 }, (_, i) => {
          if (!indices.has(i)) return { kind: "empty", whacked: false };
          const roll = Math.random();
          let kind: SlotKind = "critter";
          if (roll < 0.17) kind = "bomb";
          else if (roll < 0.23) kind = "freeze";
          else if (roll < 0.39) kind = "golden";
          return { kind, whacked: false };
        })
      );

      spawnTimeout = setTimeout(() => {
        spawnWave();
      }, stayMs);
    };

    spawnWave();
    return () => clearTimeout(spawnTimeout);
  }, [phase]);

  const handleTap = (idx: number) => {
    if (phase !== "playing") return;
    const slot = slots[idx];
    if (!slot || slot.kind === "empty" || slot.whacked) return;

    if (slot.kind === "bomb") {
      scoreRef.current = Math.max(0, scoreRef.current - 200);
      setScore(scoreRef.current);
      setCombo(0);
      arcadeSound.bomb();
      navigator.vibrate?.(45);
      if (gridRef.current) {
        gsap.fromTo(gridRef.current, { x: -6 }, { x: 0, duration: 0.3, ease: "elastic.out(1, 0.3)" });
      }
      setSlots((prev) =>
        prev.map((s, i) =>
          i === idx ? { kind: "empty", whacked: true, popupText: "BOOM!", popupColor: "#ef4444" } : s
        )
      );
    } else if (slot.kind === "freeze") {
      timeRef.current = Math.min(60, timeRef.current + 5);
      setTimeLeft(timeRef.current);
      arcadeSound.powerup();
      navigator.vibrate?.(20);
      setSlots((prev) =>
        prev.map((s, i) =>
          i === idx ? { kind: "empty", whacked: true, popupText: "+5s!", popupColor: "#38bdf8" } : s
        )
      );
    } else {
      const nextCombo = combo + 1;
      const feverMult = nextCombo >= 5 ? 2 : 1;
      const base = slot.kind === "golden" ? 300 : 100;
      const gained = base * feverMult;
      scoreRef.current += gained;
      setScore(scoreRef.current);
      setCombo(nextCombo);
      setHits((h) => h + 1);
      if (nextCombo === 5) arcadeSound.fever();
      else if (nextCombo % 5 === 0) arcadeSound.combo(2);
      else arcadeSound.hit();
      navigator.vibrate?.(15);

      setSlots((prev) =>
        prev.map((s, i) =>
          i === idx
            ? {
                kind: "empty",
                whacked: true,
                popupText: `+${gained}`,
                popupColor: feverMult > 1 ? "#fde68a" : "#e5a93c",
              }
            : s
        )
      );
    }
  };

  const localBest = getPersonalBest("mole-blitz", "default")?.score ?? 0;
  const isFever = combo >= 5;

  return (
    <div className="relative flex-1 min-h-0 w-full max-w-md mx-auto px-4 py-3 flex flex-col justify-between gap-3">
      <CountdownOverlay
        active={phase === "countdown"}
        label="45s Reflex Blitz"
        onComplete={() => setPhase("playing")}
      />

      {/* HUD */}
      <div
        className="shrink-0 grid grid-cols-3 bg-[#111113] border border-[#27272a] rounded-xl px-3.5 py-2.5 text-xs"
        style={{ fontFamily: "var(--font-arcade-mono)" }}
      >
        <div>
          <span className="text-[#a1a1aa] block">Score</span>
          <span className="text-lg font-bold tabular-nums text-[#f4f4f5]">
            {score.toLocaleString()}
          </span>
        </div>
        <div className="text-center">
          <span className="text-[#a1a1aa] flex items-center justify-center gap-1">
            {isFever && <Zap size={11} className="text-[#fde68a]" />}
            {isFever ? "2× FEVER" : "Combo"}
          </span>
          <span className="text-lg font-bold tabular-nums text-[#e5a93c]">
            {combo}x
          </span>
        </div>
        <div className="text-right">
          <span className="text-[#a1a1aa] block">Time</span>
          <span
            className={`text-lg font-bold tabular-nums ${
              timeLeft <= 8 ? "text-red-400" : "text-[#f4f4f5]"
            }`}
          >
            {timeLeft}s
          </span>
        </div>
      </div>

      {/* 3x3 Reflex Grid */}
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <div ref={gridRef} className="w-full max-w-[360px] grid grid-cols-3 gap-3">
          {slots.map((slot, idx) => {
            const active = slot.kind !== "empty";
            return (
              <button
                key={idx}
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleTap(idx);
                }}
                aria-label={`Pod ${idx + 1}`}
                className={`relative aspect-square rounded-2xl border flex items-center justify-center select-none touch-none transition-colors ${
                  slot.kind === "bomb"
                    ? "bg-[#1a1111] border-red-500/70"
                    : slot.kind === "freeze"
                    ? "bg-[#0d1924] border-sky-400/70"
                    : slot.kind === "golden"
                    ? "bg-[#1b1710] border-[#e5a93c]"
                    : active
                    ? "bg-[#18181b] border-[#52525b]"
                    : isFever
                    ? "bg-[#14120c] border-[#3d3017]"
                    : "bg-[#111113] border-[#27272a]"
                }`}
              >
                {active ? (
                  <SlotSprite kind={slot.kind} />
                ) : (
                  <span className="w-10 h-3 rounded-full bg-[#09090b] border border-[#27272a]" />
                )}

                {slot.popupText && (
                  <span
                    className="absolute -top-2 text-xs font-bold pointer-events-none"
                    style={{
                      color: slot.popupColor,
                      fontFamily: "var(--font-arcade-mono)",
                    }}
                  >
                    {slot.popupText}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <p className="shrink-0 text-center text-xs text-[#a1a1aa] pb-1">
        Critter +100 | Gold +300 | Clock +5s | 5× Combo = 2× Fever
      </p>

      {phase === "ready" && (
        <div className="fixed inset-0 z-40 bg-[#09090b]/90 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#111113] border border-[#27272a] rounded-xl p-6 text-center space-y-4">
            <h2
              className="text-2xl font-bold text-[#f4f4f5]"
              style={{ fontFamily: "var(--font-arcade-display)" }}
            >
              Mole Blitz
            </h2>
            <p className="text-sm text-[#a1a1aa]">
              45 seconds of rapid strikes. Build a 5× combo for 2× Fever, grab +5s clocks, dodge red bombs.
            </p>
            {localBest > 0 && (
              <p
                className="text-xs text-[#e5a93c] tabular-nums"
                style={{ fontFamily: "var(--font-arcade-mono)" }}
              >
                Personal Best: {localBest.toLocaleString()} pts
              </p>
            )}
            <button
              type="button"
              onClick={startCountdown}
              className="w-full h-12 rounded-xl bg-[#f4f4f5] text-[#09090b] font-semibold text-sm inline-flex items-center justify-center gap-2"
            >
              <Play size={16} fill="currentColor" />
              <span>Start 45s Blitz</span>
            </button>
          </div>
        </div>
      )}

      {phase === "done" && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#111113] border border-[#27272a] rounded-xl p-5 text-center space-y-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#a1a1aa]">Time Up</p>
              <p
                className="text-3xl font-bold tabular-nums text-[#f4f4f5] mt-1"
                style={{ fontFamily: "var(--font-arcade-mono)" }}
              >
                {score.toLocaleString()} pts
              </p>
              {isNewBest && (
                <p className="text-xs font-medium text-[#e5a93c] mt-1">New Personal Best</p>
              )}
            </div>

            <div className="bg-[#09090b] border border-[#27272a] rounded-xl p-3 flex items-center justify-between text-xs">
              <span className="text-[#a1a1aa]">Total Hits</span>
              <span
                className="text-[#e5a93c] font-semibold tabular-nums"
                style={{ fontFamily: "var(--font-arcade-mono)" }}
              >
                {hits}
              </span>
            </div>

            <ScoreSubmitBar
              gameSlug="mole-blitz"
              mode="default"
              score={score}
              meta={{ hits }}
            />

            <button
              type="button"
              onClick={startCountdown}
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
