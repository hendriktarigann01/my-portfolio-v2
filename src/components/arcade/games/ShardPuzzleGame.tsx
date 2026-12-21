"use client";

import { useEffect, useState, useCallback } from "react";
import { Eye, RotateCcw, Sparkles } from "lucide-react";
import { arcadeSound } from "@/lib/arcade/sound";
import { savePersonalBest, getPersonalBest } from "@/lib/arcade/storage";
import { ScoreSubmitBar } from "@/components/arcade/LeaderboardSheet";
import { CountdownOverlay } from "@/components/arcade/CountdownOverlay";

type PuzzleSize = "3x3" | "4x4" | "5x5";

const PUZZLE_MODES: Record<PuzzleSize, { n: number; timeLimit: number; mult: number }> = {
  "3x3": { n: 3, timeLimit: 180, mult: 1 },
  "4x4": { n: 4, timeLimit: 240, mult: 1.5 },
  "5x5": { n: 5, timeLimit: 300, mult: 2 },
};

const ARTWORKS = [
  { id: "observatory", label: "Observatory", src: "/assets/arcade/puzzle/observatory.webp" },
  { id: "botanical", label: "Conservatory", src: "/assets/arcade/puzzle/botanical.webp" },
  { id: "metro", label: "Metro Dusk", src: "/assets/arcade/puzzle/metro.webp" },
];

function createScrambledTiles(count: number): number[] {
  const arr = Array.from({ length: count }, (_, i) => i);
  do {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  } while (arr.every((val, idx) => val === idx));
  return arr;
}

export default function ShardPuzzleGame({
  onScoreSaved,
  onModeChange,
}: {
  onScoreSaved?: () => void;
  onModeChange?: (mode: string) => void;
}) {
  const [artIdx, setArtIdx] = useState(0);
  const [mode, setMode] = useState<PuzzleSize>("3x3");
  const [countingDown, setCountingDown] = useState(false);
  const [tiles, setTiles] = useState<number[]>(() => createScrambledTiles(9));
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [hintSlots, setHintSlots] = useState<[number, number] | null>(null);
  const [moves, setMoves] = useState(0);
  const [timeLeft, setTimeLeft] = useState(180);
  const [peeking, setPeeking] = useState(false);
  const [phase, setPhase] = useState<"playing" | "won" | "lost">("playing");
  const [finalScore, setFinalScore] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const cfg = PUZZLE_MODES[mode];
  const gridN = cfg.n;
  const totalTiles = gridN * gridN;

  const resetPuzzle = useCallback(
    (nextMode: PuzzleSize, nextArtIdx = artIdx, withCountdown = true) => {
      arcadeSound.click();
      const nextCfg = PUZZLE_MODES[nextMode];
      setMode(nextMode);
      setArtIdx(nextArtIdx);
      onModeChange?.(nextMode);
      setTiles(createScrambledTiles(nextCfg.n * nextCfg.n));
      setSelectedSlot(null);
      setHintSlots(null);
      setMoves(0);
      setTimeLeft(nextCfg.timeLimit);
      setPhase("playing");
      setFinalScore(0);
      setIsNewBest(false);
      if (withCountdown) setCountingDown(true);
    },
    [artIdx, onModeChange]
  );

  useEffect(() => {
    if (countingDown || phase !== "playing") return;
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
  }, [countingDown, phase]);

  const handleAutoHint = () => {
    if (phase !== "playing" || peeking || countingDown) return;
    const wrongIdx = tiles.findIndex((val, idx) => val !== idx);
    if (wrongIdx < 0) return;
    const targetTileCurrentSlot = tiles.indexOf(wrongIdx);
    arcadeSound.lifeline();
    setHintSlots([wrongIdx, targetTileCurrentSlot]);
    setTimeout(() => setHintSlots(null), 2200);
  };

  const handleTileTap = (slotIdx: number) => {
    if (phase !== "playing" || peeking || countingDown) return;

    if (selectedSlot === null) {
      arcadeSound.tick();
      setSelectedSlot(slotIdx);
      return;
    }

    if (selectedSlot === slotIdx) {
      setSelectedSlot(null);
      return;
    }

    arcadeSound.flip();
    const nextTiles = [...tiles];
    [nextTiles[selectedSlot], nextTiles[slotIdx]] = [
      nextTiles[slotIdx],
      nextTiles[selectedSlot],
    ];
    const nextMoves = moves + 1;
    setTiles(nextTiles);
    setMoves(nextMoves);
    setSelectedSlot(null);
    setHintSlots(null);

    if (nextTiles.every((val, idx) => val === idx)) {
      const elapsedSec = cfg.timeLimit - timeLeft;
      const raw = (1200 + timeLeft * 8 - nextMoves * 12) * cfg.mult;
      const computed = Math.max(500, Math.round(raw));
      setFinalScore(computed);
      setPhase("won");
      const best = savePersonalBest("shard-puzzle", mode, computed, elapsedSec * 1000);
      setIsNewBest(best);
      arcadeSound.win();
      onScoreSaved?.();
    }
  };

  const correctCount = tiles.filter((val, idx) => val === idx).length;
  const bestScore = getPersonalBest("shard-puzzle", mode)?.score ?? 0;
  const activeArt = ARTWORKS[artIdx];

  return (
    <div className="relative flex-1 min-h-0 w-full max-w-md mx-auto px-4 py-3 flex flex-col justify-between gap-2.5">
      <CountdownOverlay
        active={countingDown}
        label={`${activeArt.label} | ${mode}`}
        onComplete={() => setCountingDown(false)}
      />

      {/* Controls Row */}
      <div className="shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {ARTWORKS.map((art, i) => (
              <button
                key={art.id}
                type="button"
                onClick={() => resetPuzzle(mode, i)}
                className={`h-8 px-2.5 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors ${
                  artIdx === i
                    ? "bg-[#18181b] text-[#f4f4f5] border-[#e5a93c]"
                    : "bg-transparent text-[#a1a1aa] border-[#27272a]"
                }`}
              >
                {art.label}
              </button>
            ))}
          </div>

          <div className="flex gap-1 shrink-0">
            {(["3x3", "4x4", "5x5"] as PuzzleSize[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => resetPuzzle(m, artIdx)}
                className={`h-8 px-2 rounded-lg text-xs font-medium border ${
                  mode === m
                    ? "bg-[#18181b] text-[#f4f4f5] border-[#e5a93c]"
                    : "bg-transparent text-[#a1a1aa] border-[#27272a]"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div
          className="grid grid-cols-4 bg-[#111113] border border-[#27272a] rounded-xl px-3 py-2 text-xs"
          style={{ fontFamily: "var(--font-arcade-mono)" }}
        >
          <div>
            <span className="text-[#a1a1aa] block">Locked</span>
            <span className="text-[#e5a93c] font-semibold tabular-nums">
              {correctCount}/{totalTiles}
            </span>
          </div>
          <div className="text-center">
            <span className="text-[#a1a1aa] block">Time</span>
            <span
              className={`font-semibold tabular-nums ${
                timeLeft <= 20 ? "text-red-400" : "text-[#f4f4f5]"
              }`}
            >
              {timeLeft}s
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

      {/* Puzzle Grid */}
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <div className="relative w-full max-w-[360px] aspect-square rounded-xl overflow-hidden border border-[#27272a] bg-[#111113] p-1">
          {peeking ? (
            <img
              src={activeArt.src}
              alt={activeArt.label}
              className="w-full h-full object-cover rounded-lg block"
            />
          ) : (
            <div
              className="w-full h-full grid gap-1"
              style={{
                gridTemplateColumns: `repeat(${gridN}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${gridN}, minmax(0, 1fr))`,
              }}
            >
              {tiles.map((tileId, slotIdx) => {
                const row = Math.floor(tileId / gridN);
                const col = tileId % gridN;
                const bgPosX = (col / (gridN - 1)) * 100;
                const bgPosY = (row / (gridN - 1)) * 100;
                const isSelected = selectedSlot === slotIdx;
                const isHinted =
                  hintSlots !== null &&
                  (hintSlots[0] === slotIdx || hintSlots[1] === slotIdx);
                const isCorrect = tileId === slotIdx;

                return (
                  <button
                    key={slotIdx}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handleTileTap(slotIdx);
                    }}
                    aria-label={`Tile ${slotIdx + 1}`}
                    style={{
                      backgroundImage: `url(${activeArt.src})`,
                      backgroundSize: `${gridN * 100}% ${gridN * 100}%`,
                      backgroundPosition: `${bgPosX}% ${bgPosY}%`,
                    }}
                    className={`w-full h-full rounded-md transition-transform select-none touch-none ${
                      isSelected
                        ? "ring-2 ring-[#e5a93c] scale-[0.94] z-10"
                        : isHinted
                        ? "ring-2 ring-sky-400 animate-pulse z-10"
                        : isCorrect
                        ? "ring-1 ring-emerald-500/40"
                        : ""
                    }`}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="shrink-0 grid grid-cols-3 gap-2 pb-1">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            setPeeking(true);
          }}
          onPointerUp={() => setPeeking(false)}
          onPointerLeave={() => setPeeking(false)}
          onPointerCancel={() => setPeeking(false)}
          className="h-12 rounded-xl bg-[#111113] border border-[#27272a] text-xs font-medium text-[#f4f4f5] inline-flex items-center justify-center gap-1.5 select-none touch-none"
        >
          <Eye size={15} className="text-[#e5a93c]" />
          <span>Peek</span>
        </button>

        <button
          type="button"
          onClick={handleAutoHint}
          className="h-12 rounded-xl bg-[#111113] border border-[#27272a] text-xs font-medium text-[#f4f4f5] inline-flex items-center justify-center gap-1.5"
        >
          <Sparkles size={15} className="text-sky-400" />
          <span>Hint</span>
        </button>

        <button
          type="button"
          onClick={() => resetPuzzle(mode, artIdx)}
          className="h-12 rounded-xl bg-[#18181b] border border-[#27272a] text-xs font-medium text-[#f4f4f5] inline-flex items-center justify-center gap-1.5"
        >
          <RotateCcw size={14} />
          <span>Shuffle</span>
        </button>
      </div>

      {(phase === "won" || phase === "lost") && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#111113] border border-[#27272a] rounded-xl p-5 text-center space-y-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#a1a1aa]">
                {phase === "won" ? `Artwork Restored (${mode})` : "Time Expired"}
              </p>
              <p
                className="text-3xl font-bold tabular-nums text-[#f4f4f5] mt-1"
                style={{ fontFamily: "var(--font-arcade-mono)" }}
              >
                {finalScore.toLocaleString()} pts
              </p>
              {isNewBest && phase === "won" && (
                <p className="text-xs font-medium text-[#e5a93c] mt-1">New Personal Best</p>
              )}
            </div>

            {phase === "won" && (
              <ScoreSubmitBar
                gameSlug="shard-puzzle"
                mode={mode}
                score={finalScore}
                durationMs={(cfg.timeLimit - timeLeft) * 1000}
                meta={{ moves, grid: mode, art: activeArt.id }}
              />
            )}

            <button
              type="button"
              onClick={() => resetPuzzle(mode, artIdx)}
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
