"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import {
  Shuffle,
  ArrowDownAZ,
  RotateCcw,
  Trash2,
  Check,
  History,
  ListChecks,
  Edit3,
} from "lucide-react";
import { arcadeSound } from "@/lib/arcade/sound";
import {
  getSpinEntries,
  getSpinHistory,
  setSpinEntries,
  setSpinHistory,
  type SpinHistoryItem,
} from "@/lib/arcade/storage";

const SLICE_COLORS = [
  "#18181b",
  "#27272a",
  "#3f3f46",
  "#262626",
  "#332916",
  "#1f2937",
];

type SpinDurationMode = "quick" | "normal" | "dramatic";
const SPIN_DURATIONS: Record<SpinDurationMode, { label: string; ms: number; turns: number }> = {
  quick: { label: "Quick", ms: 2400, turns: 4 },
  normal: { label: "Normal", ms: 4200, turns: 7 },
  dramatic: { label: "Dramatic", ms: 6500, turns: 11 },
};

const PRESETS: { label: string; items: string[] }[] = [
  {
    label: "Makan Apa?",
    items: ["Nasi Goreng", "Bakmi Jawa", "Ayam Bakar", "Ramen", "Sate Taichan", "Gado-Gado"],
  },
  {
    label: "Siapa Bayar?",
    items: ["Player 1", "Player 2", "Player 3", "Player 4", "Patungan"],
  },
  {
    label: "Truth or Dare",
    items: ["Truth", "Dare", "Skip", "Double Dare", "Mystery", "Ask Anything"],
  },
];

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
}

export default function SpinForgeGame() {
  const [rawText, setRawText] = useState<string>(() => getSpinEntries().join("\n"));
  const [hiddenIndices, setHiddenIndices] = useState<number[]>([]);
  const [editorTab, setEditorTab] = useState<"edit" | "list" | "history">("edit");
  const [durationMode, setDurationMode] = useState<SpinDurationMode>("normal");
  const [history, setHistory] = useState<SpinHistoryItem[]>(() => getSpinHistory());

  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [winnerRawIndex, setWinnerRawIndex] = useState<number>(-1);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const winnerCardRef = useRef<HTMLDivElement | null>(null);
  const angleRef = useRef(0);
  const confettiRef = useRef<ConfettiPiece[]>([]);

  const allEntries = useMemo(() => {
    return rawText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .slice(0, 32);
  }, [rawText]);

  const activeEntries = useMemo(() => {
    return allEntries
      .map((label, rawIdx) => ({ label, rawIdx }))
      .filter((item) => !hiddenIndices.includes(item.rawIdx));
  }, [allEntries, hiddenIndices]);

  useEffect(() => {
    if (allEntries.length > 0) {
      setSpinEntries(allEntries);
    }
  }, [allEntries]);

  useEffect(() => {
    if (winner && winnerCardRef.current) {
      gsap.fromTo(
        winnerCardRef.current,
        { scale: 0.85, opacity: 0, y: 12 },
        { scale: 1, opacity: 1, y: 0, duration: 0.35, ease: "back.out(1.7)" }
      );
    }
  }, [winner]);

  const drawWheel = (angle: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = canvas.width / dpr;
    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 10;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    const list =
      activeEntries.length > 0
        ? activeEntries.map((e) => e.label)
        : ["Enable 2+ Options"];
    const arc = (Math.PI * 2) / list.length;

    for (let i = 0; i < list.length; i++) {
      const start = angle + i * arc;
      const end = start + arc;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = SLICE_COLORS[i % SLICE_COLORS.length];
      ctx.fill();
      ctx.strokeStyle = "#09090b";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(start + arc / 2);
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#f4f4f5";
      const fontSize = list.length > 14 ? 11 : list.length > 8 ? 13 : 15;
      ctx.font = `600 ${fontSize}px sans-serif`;
      const label = list[i].length > 16 ? `${list[i].slice(0, 15)}…` : list[i];
      ctx.fillText(label, radius - 16, 0);
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = "#3f3f46";
    ctx.lineWidth = 3;
    ctx.stroke();

    for (const p of confettiRef.current) {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }

    ctx.restore();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const side = Math.min(parent.clientWidth, 380);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = side * dpr;
      canvas.height = side * dpr;
      canvas.style.width = `${side}px`;
      canvas.style.height = `${side}px`;
      drawWheel(angleRef.current);
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEntries]);

  useEffect(() => {
    if (!spinning) {
      drawWheel(angleRef.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEntries, spinning]);

  const handleSpin = () => {
    if (spinning || activeEntries.length < 2) return;
    arcadeSound.click();
    setWinner(null);
    setSpinning(true);

    const cfg = SPIN_DURATIONS[durationMode];
    const startAngle = angleRef.current;
    const extraTurns = cfg.turns + Math.random() * 3;
    const totalDelta = extraTurns * Math.PI * 2;
    const startTs = performance.now();
    const arc = (Math.PI * 2) / activeEntries.length;
    let lastSliceIdx = -1;

    const animate = (now: number) => {
      const t = Math.min((now - startTs) / cfg.ms, 1);
      const ease = 1 - Math.pow(1 - t, 5);
      const current = startAngle + totalDelta * ease;
      angleRef.current = current;

      const pointerAngle =
        (((-Math.PI / 2 - current) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const sliceIdx = Math.floor(pointerAngle / arc) % activeEntries.length;
      if (sliceIdx !== lastSliceIdx) {
        lastSliceIdx = sliceIdx;
        arcadeSound.tick();
      }

      drawWheel(current);

      if (t < 1) {
        requestAnimationFrame(animate);
      } else {
        setSpinning(false);
        const picked = activeEntries[sliceIdx];
        setWinner(picked.label);
        setWinnerRawIndex(picked.rawIdx);
        arcadeSound.win();

        const nextHistory = [
          { value: picked.label, at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
          ...history,
        ].slice(0, 20);
        setHistory(nextHistory);
        setSpinHistory(nextHistory);

        const canvas = canvasRef.current;
        const size = canvas ? canvas.clientWidth : 320;
        const colors = ["#e5a93c", "#f4f4f5", "#fde68a", "#a1a1aa"];
        confettiRef.current = Array.from({ length: 44 }, () => ({
          x: size / 2,
          y: size / 2,
          vx: (Math.random() - 0.5) * 340,
          vy: (Math.random() - 0.7) * 340,
          size: 4 + Math.random() * 4,
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 1,
        }));

        let cLast = performance.now();
        const animConfetti = (ts: number) => {
          const dt = Math.min((ts - cLast) / 1000, 0.05);
          cLast = ts;
          confettiRef.current = confettiRef.current
            .map((p) => ({
              ...p,
              x: p.x + p.vx * dt,
              y: p.y + p.vy * dt,
              vy: p.vy + 420 * dt,
              life: p.life - dt * 0.9,
            }))
            .filter((p) => p.life > 0);
          drawWheel(angleRef.current);
          if (confettiRef.current.length > 0) requestAnimationFrame(animConfetti);
        };
        requestAnimationFrame(animConfetti);
      }
    };

    requestAnimationFrame(animate);
  };

  const handleShuffle = () => {
    arcadeSound.tick();
    const copy = [...allEntries];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setHiddenIndices([]);
    setRawText(copy.join("\n"));
  };

  const handleSort = () => {
    arcadeSound.tick();
    setHiddenIndices([]);
    setRawText([...allEntries].sort((a, b) => a.localeCompare(b)).join("\n"));
  };

  const handleRemoveWinner = () => {
    if (winnerRawIndex < 0) return;
    arcadeSound.click();
    const next = allEntries.filter((_, i) => i !== winnerRawIndex);
    setHiddenIndices([]);
    setRawText(next.join("\n"));
    setWinner(null);
    setWinnerRawIndex(-1);
  };

  const toggleEntryVisible = (rawIdx: number) => {
    arcadeSound.tick();
    setHiddenIndices((prev) =>
      prev.includes(rawIdx) ? prev.filter((i) => i !== rawIdx) : [...prev, rawIdx]
    );
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Wheel Stage */}
      <div className="lg:col-span-7 flex flex-col items-center justify-center bg-[#111113] border border-[#27272a] rounded-xl p-4 sm:p-6 space-y-4">
        <div className="relative flex items-center justify-center w-full max-w-[380px]">
          <div
            aria-hidden="true"
            className="absolute -top-1 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[11px] border-l-transparent border-r-[11px] border-r-transparent border-t-[20px] border-t-[#e5a93c]"
          />
          <canvas ref={canvasRef} className="block" />
          <button
            type="button"
            disabled={spinning || activeEntries.length < 2}
            onClick={handleSpin}
            className="absolute w-16 h-16 rounded-full bg-[#e5a93c] hover:bg-[#f0b952] disabled:opacity-50 text-[#09090b] font-bold text-xs tracking-wider border-4 border-[#09090b] transition-transform active:scale-95"
            style={{ fontFamily: "var(--font-arcade-display)" }}
          >
            {spinning ? "..." : "SPIN"}
          </button>
        </div>

        {/* Spin Power Selector */}
        <div className="flex items-center gap-1.5">
          {(Object.keys(SPIN_DURATIONS) as SpinDurationMode[]).map((k) => (
            <button
              key={k}
              type="button"
              disabled={spinning}
              onClick={() => {
                arcadeSound.tick();
                setDurationMode(k);
              }}
              className={`h-8 px-3 rounded-lg text-xs font-medium border transition-colors ${
                durationMode === k
                  ? "bg-[#18181b] text-[#f4f4f5] border-[#e5a93c]"
                  : "bg-transparent text-[#a1a1aa] border-[#27272a]"
              }`}
            >
              {SPIN_DURATIONS[k].label}
            </button>
          ))}
        </div>
      </div>

      {/* Options & History Panel */}
      <div className="lg:col-span-5 bg-[#111113] border border-[#27272a] rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setEditorTab("edit")}
              className={`h-9 px-2.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1 ${
                editorTab === "edit"
                  ? "bg-[#18181b] text-[#f4f4f5] border-[#e5a93c]"
                  : "border-[#27272a] text-[#a1a1aa]"
              }`}
            >
              <Edit3 size={13} />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => setEditorTab("list")}
              className={`h-9 px-2.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1 ${
                editorTab === "list"
                  ? "bg-[#18181b] text-[#f4f4f5] border-[#e5a93c]"
                  : "border-[#27272a] text-[#a1a1aa]"
              }`}
            >
              <ListChecks size={13} />
              <span>Toggle ({activeEntries.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setEditorTab("history")}
              className={`h-9 px-2.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1 ${
                editorTab === "history"
                  ? "bg-[#18181b] text-[#f4f4f5] border-[#e5a93c]"
                  : "border-[#27272a] text-[#a1a1aa]"
              }`}
            >
              <History size={13} />
              <span>Log ({history.length})</span>
            </button>
          </div>
        </div>

        {editorTab === "edit" && (
          <>
            <textarea
              value={rawText}
              onChange={(e) => {
                setHiddenIndices([]);
                setRawText(e.target.value);
              }}
              disabled={spinning}
              rows={7}
              placeholder="Type options here, one per line..."
              className="w-full rounded-xl bg-[#09090b] border border-[#27272a] focus:border-[#e5a93c] outline-none p-3 text-sm text-[#f4f4f5] leading-relaxed resize-y"
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={handleShuffle}
                  disabled={spinning || allEntries.length < 2}
                  className="h-9 px-2.5 rounded-lg bg-[#18181b] border border-[#27272a] text-xs text-[#f4f4f5] inline-flex items-center gap-1 disabled:opacity-40"
                >
                  <Shuffle size={13} />
                  <span>Shuffle</span>
                </button>
                <button
                  type="button"
                  onClick={handleSort}
                  disabled={spinning || allEntries.length < 2}
                  className="h-9 px-2.5 rounded-lg bg-[#18181b] border border-[#27272a] text-xs text-[#f4f4f5] inline-flex items-center gap-1 disabled:opacity-40"
                >
                  <ArrowDownAZ size={13} />
                  <span>Sort</span>
                </button>
              </div>
              <button
                type="button"
                disabled={spinning}
                onClick={() => {
                  arcadeSound.click();
                  setHiddenIndices([]);
                  setRawText(PRESETS[0].items.join("\n"));
                }}
                className="h-9 px-2.5 rounded-lg border border-[#27272a] text-xs text-[#a1a1aa] hover:text-[#f4f4f5] inline-flex items-center gap-1"
              >
                <RotateCcw size={12} />
                <span>Reset</span>
              </button>
            </div>
            <div className="flex items-center flex-wrap gap-1.5 pt-1">
              {PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  disabled={spinning}
                  onClick={() => {
                    arcadeSound.tick();
                    setHiddenIndices([]);
                    setRawText(preset.items.join("\n"));
                  }}
                  className="h-8 px-2.5 rounded-lg bg-[#18181b] hover:bg-[#27272a] border border-[#27272a] text-xs text-[#a1a1aa] hover:text-[#f4f4f5]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </>
        )}

        {editorTab === "list" && (
          <div className="max-h-64 overflow-y-auto divide-y divide-[#27272a] border border-[#27272a] rounded-xl bg-[#09090b]">
            {allEntries.map((item, idx) => {
              const checked = !hiddenIndices.includes(idx);
              return (
                <label
                  key={idx}
                  className="flex items-center justify-between px-3 py-2.5 text-sm cursor-pointer hover:bg-[#111113]"
                >
                  <span className={checked ? "text-[#f4f4f5]" : "text-[#52525b] line-through"}>
                    {item}
                  </span>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={spinning}
                    onChange={() => toggleEntryVisible(idx)}
                    className="accent-[#e5a93c] w-4 h-4"
                  />
                </label>
              );
            })}
          </div>
        )}

        {editorTab === "history" && (
          <div className="space-y-2">
            {history.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#a1a1aa]">No spins recorded yet.</p>
            ) : (
              <>
                <div className="max-h-56 overflow-y-auto divide-y divide-[#27272a] border border-[#27272a] rounded-xl bg-[#09090b]">
                  {history.map((h, idx) => (
                    <div key={idx} className="px-3 py-2 flex items-center justify-between text-xs">
                      <span className="text-[#f4f4f5] font-medium truncate">{h.value}</span>
                      <span
                        className="text-[#a1a1aa] tabular-nums shrink-0"
                        style={{ fontFamily: "var(--font-arcade-mono)" }}
                      >
                        {h.at}
                      </span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setHistory([]);
                    setSpinHistory([]);
                  }}
                  className="text-xs text-[#a1a1aa] hover:text-[#f4f4f5]"
                >
                  Clear history
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* GSAP Winner Modal */}
      {winner && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div
            ref={winnerCardRef}
            className="w-full max-w-sm bg-[#111113] border border-[#e5a93c] rounded-xl p-5 text-center space-y-4"
          >
            <div>
              <p className="text-xs uppercase tracking-wider text-[#a1a1aa]">Selected Result</p>
              <p
                className="text-2xl font-bold text-[#e5a93c] mt-1 wrap-break-word"
                style={{ fontFamily: "var(--font-arcade-display)" }}
              >
                {winner}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleRemoveWinner}
                disabled={activeEntries.length <= 2}
                className="h-11 px-3 rounded-lg bg-[#18181b] border border-[#27272a] text-sm text-[#f4f4f5] inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
              >
                <Trash2 size={15} />
                <span>Remove</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  arcadeSound.click();
                  setWinner(null);
                }}
                className="h-11 px-3 rounded-lg bg-[#f4f4f5] text-[#09090b] font-semibold text-sm inline-flex items-center justify-center gap-1.5"
              >
                <Check size={15} />
                <span>Keep</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
