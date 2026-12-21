"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { ChevronLeft, ChevronRight, Heart, Play, RotateCcw, Zap, Magnet } from "lucide-react";
import { arcadeSound } from "@/lib/arcade/sound";
import { savePersonalBest, getPersonalBest } from "@/lib/arcade/storage";
import { ScoreSubmitBar } from "@/components/arcade/LeaderboardSheet";
import { CountdownOverlay } from "@/components/arcade/CountdownOverlay";

type StarDropMode = "timed" | "endless";

interface FallingItem {
  x: number;
  y: number;
  speed: number;
  radius: number;
  kind: "crystal" | "prism" | "fever" | "magnet" | "meteor";
  rot: number;
  rotSpeed: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export default function StarDropGame({
  onScoreSaved,
  onModeChange,
}: {
  onScoreSaved?: () => void;
  onModeChange?: (mode: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [mode, setMode] = useState<StarDropMode>("timed");
  const [phase, setPhase] = useState<"ready" | "countdown" | "playing" | "gameover">("ready");
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(60);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [caughtCount, setCaughtCount] = useState(0);
  const [feverSec, setFeverSec] = useState(0);
  const [magnetSec, setMagnetSec] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const inputRef = useRef<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  });

  const stateRef = useRef({
    width: 390,
    height: 480,
    podX: 195,
    podWidth: 74,
    items: [] as FallingItem[],
    particles: [] as Particle[],
    popups: [] as FloatingText[],
    spawnTimer: 0,
    elapsed: 0,
    timeLeft: 60,
    score: 0,
    lives: 3,
    combo: 0,
    maxCombo: 0,
    caught: 0,
    feverTimer: 0,
    magnetTimer: 0,
    shakeTimer: 0,
    flashColor: "",
    flashAlpha: 0,
    mode: "timed" as StarDropMode,
  });

  const beginCountdown = useCallback(
    (selectedMode: StarDropMode) => {
      arcadeSound.click();
      setMode(selectedMode);
      onModeChange?.(selectedMode);

      const s = stateRef.current;
      s.mode = selectedMode;
      s.podX = s.width / 2;
      s.items = [];
      s.particles = [];
      s.popups = [];
      s.spawnTimer = 0.2;
      s.elapsed = 0;
      s.timeLeft = 60;
      s.score = 0;
      s.lives = 3;
      s.combo = 0;
      s.maxCombo = 0;
      s.caught = 0;
      s.feverTimer = 0;
      s.magnetTimer = 0;
      s.shakeTimer = 0;
      s.flashAlpha = 0;
      inputRef.current.left = false;
      inputRef.current.right = false;

      setScore(0);
      setLives(3);
      setTimeLeft(60);
      setCombo(0);
      setMaxCombo(0);
      setCaughtCount(0);
      setFeverSec(0);
      setMagnetSec(0);
      setIsNewBest(false);
      setPhase("countdown");
    },
    [onModeChange]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") inputRef.current.left = true;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") inputRef.current.right = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") inputRef.current.left = false;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") inputRef.current.right = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(260, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;

      const s = stateRef.current;
      const ratio = s.width > 0 ? s.podX / s.width : 0.5;
      s.width = w;
      s.height = h;
      s.podWidth = Math.min(90, Math.max(66, Math.round(w * 0.19)));
      s.podX = Math.min(w - s.podWidth / 2 - 8, Math.max(s.podWidth / 2 + 8, ratio * w));
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const spawnBurst = (x: number, y: number, color: string, count = 12) => {
      const s = stateRef.current;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 70 + Math.random() * 140;
        s.particles.push({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          life: 1,
          color,
          size: 3 + Math.random() * 3,
        });
      }
    };

    const drawStatic = () => {
      const s = stateRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.save();
      ctx.scale(dpr, dpr);

      if (s.shakeTimer > 0) {
        ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
      }

      ctx.fillStyle = "#09090b";
      ctx.fillRect(0, 0, s.width, s.height);

      // Lane lines (glow amber in Fever Mode)
      ctx.strokeStyle = s.feverTimer > 0 ? "rgba(229,169,60,0.22)" : "#18181b";
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const lx = (s.width / 4) * i;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, s.height);
        ctx.stroke();
      }

      // Items
      for (const item of s.items) {
        ctx.save();
        ctx.translate(item.x, item.y);
        ctx.rotate(item.rot);
        if (item.kind === "meteor") {
          ctx.beginPath();
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * Math.PI * 2;
            const r = item.radius * (i % 2 === 0 ? 1 : 0.72);
            if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.fillStyle = "#27272a";
          ctx.fill();
          ctx.strokeStyle = "#ef4444";
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (item.kind === "fever") {
          // 4-point star
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const r = i % 2 === 0 ? item.radius * 1.15 : item.radius * 0.45;
            if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.fillStyle = "#fde68a";
          ctx.fill();
          ctx.strokeStyle = "#e5a93c";
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (item.kind === "magnet") {
          ctx.beginPath();
          ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
          ctx.fillStyle = "#18181b";
          ctx.fill();
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(-5, -5, 10, 10);
        } else {
          const isPrism = item.kind === "prism";
          ctx.beginPath();
          ctx.moveTo(0, -item.radius);
          ctx.lineTo(item.radius * 0.72, 0);
          ctx.lineTo(0, item.radius);
          ctx.lineTo(-item.radius * 0.72, 0);
          ctx.closePath();
          ctx.fillStyle = isPrism ? "#f4f4f5" : "#e5a93c";
          ctx.fill();
          ctx.strokeStyle = isPrism ? "#e5a93c" : "#fde68a";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Particles
      for (const p of s.particles) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Pod + Magnet Field
      const podY = s.height - 32;
      const half = s.podWidth / 2;
      if (s.magnetTimer > 0) {
        ctx.beginPath();
        ctx.arc(s.podX, podY, half + 26, Math.PI, 0);
        ctx.strokeStyle = "rgba(56,189,248,0.45)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(s.podX, podY);
      ctx.beginPath();
      ctx.moveTo(-half, 8);
      ctx.lineTo(-half + 10, -10);
      ctx.lineTo(half - 10, -10);
      ctx.lineTo(half, 8);
      ctx.lineTo(half - 8, 18);
      ctx.lineTo(-half + 8, 18);
      ctx.closePath();
      ctx.fillStyle = s.feverTimer > 0 ? "#2b2110" : "#18181b";
      ctx.fill();
      ctx.strokeStyle = s.feverTimer > 0 ? "#fde68a" : "#e5a93c";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = "#e5a93c";
      ctx.fillRect(-half * 0.45, -2, half * 0.9, 5);
      ctx.restore();

      // Floating Score Popups
      ctx.font = "700 14px monospace";
      ctx.textAlign = "center";
      for (const pop of s.popups) {
        ctx.globalAlpha = Math.max(0, pop.life);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.globalAlpha = 1;

      if (s.flashAlpha > 0.01) {
        ctx.fillStyle =
          s.flashColor === "red"
            ? `rgba(239,68,68,${s.flashAlpha})`
            : `rgba(229,169,60,${s.flashAlpha})`;
        ctx.fillRect(0, 0, s.width, s.height);
      }

      ctx.restore();
    };

    const finishRun = () => {
      const s = stateRef.current;
      const best = savePersonalBest("star-drop", s.mode, s.score);
      setIsNewBest(best);
      setPhase("gameover");
      if (s.mode === "timed") arcadeSound.win();
      else arcadeSound.gameOver();
      onScoreSaved?.();
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      if (phase === "playing") {
        const s = stateRef.current;
        s.elapsed += dt;

        if (s.mode === "timed") {
          s.timeLeft = Math.max(0, s.timeLeft - dt);
          setTimeLeft(Math.ceil(s.timeLeft));
          if (s.timeLeft <= 0) {
            finishRun();
            drawStatic();
            return;
          }
        }

        if (s.feverTimer > 0) {
          s.feverTimer = Math.max(0, s.feverTimer - dt);
          setFeverSec(Math.ceil(s.feverTimer));
        }
        if (s.magnetTimer > 0) {
          s.magnetTimer = Math.max(0, s.magnetTimer - dt);
          setMagnetSec(Math.ceil(s.magnetTimer));
        }
        if (s.shakeTimer > 0) {
          s.shakeTimer = Math.max(0, s.shakeTimer - dt);
        }

        const podSpeed = Math.max(340, s.width * 0.9);
        if (inputRef.current.left && !inputRef.current.right) s.podX -= podSpeed * dt;
        else if (inputRef.current.right && !inputRef.current.left) s.podX += podSpeed * dt;
        s.podX = Math.min(s.width - s.podWidth / 2 - 8, Math.max(s.podWidth / 2 + 8, s.podX));

        s.spawnTimer -= dt;
        const difficulty = 1 + Math.min(s.elapsed / 32, 1.9);
        if (s.spawnTimer <= 0) {
          s.spawnTimer = Math.max(0.24, 0.68 - s.elapsed * 0.008);
          const roll = Math.random();
          let kind: FallingItem["kind"] = "crystal";
          if (roll < 0.3) kind = "meteor";
          else if (roll < 0.35) kind = "fever";
          else if (roll < 0.4) kind = "magnet";
          else if (roll < 0.52) kind = "prism";

          const radius = kind === "meteor" ? 17 : kind === "prism" || kind === "fever" ? 15 : 13;
          const margin = 24;
          s.items.push({
            x: margin + Math.random() * Math.max(40, s.width - margin * 2),
            y: -24,
            speed: (190 + Math.random() * 100) * difficulty,
            radius,
            kind,
            rot: Math.random() * Math.PI,
            rotSpeed: (Math.random() - 0.5) * 3,
          });
        }

        const podY = s.height - 32;
        const half = s.podWidth / 2;
        const nextItems: FallingItem[] = [];

        for (const item of s.items) {
          item.y += item.speed * dt;
          item.rot += item.rotSpeed * dt;

          // Magnet pulls non-meteor items smoothly toward pod
          if (s.magnetTimer > 0 && item.kind !== "meteor" && item.y > s.height * 0.35) {
            const dx = s.podX - item.x;
            item.x += Math.sign(dx) * Math.min(Math.abs(dx), 260 * dt);
          }

          const hitX = Math.abs(item.x - s.podX) <= half + item.radius * 0.6;
          const hitY = item.y + item.radius >= podY - 12 && item.y - item.radius <= podY + 18;

          if (hitX && hitY) {
            if (item.kind === "meteor") {
              s.combo = 0;
              s.shakeTimer = 0.25;
              s.flashColor = "red";
              s.flashAlpha = 0.24;
              setCombo(0);
              arcadeSound.bomb();
              navigator.vibrate?.(45);
              spawnBurst(item.x, podY, "#ef4444", 14);

              if (s.mode === "timed") {
                s.score = Math.max(0, s.score - 150);
                setScore(s.score);
                s.popups.push({ x: item.x, y: podY - 18, text: "-150", color: "#ef4444", life: 1 });
              } else {
                s.lives -= 1;
                setLives(s.lives);
                s.popups.push({ x: item.x, y: podY - 18, text: "-1 LIFE", color: "#ef4444", life: 1 });
                if (s.lives <= 0) {
                  finishRun();
                  drawStatic();
                  return;
                }
              }
            } else if (item.kind === "fever") {
              s.feverTimer = 6;
              setFeverSec(6);
              arcadeSound.fever();
              spawnBurst(item.x, podY, "#fde68a", 16);
              s.popups.push({ x: item.x, y: podY - 20, text: "2x FEVER!", color: "#fde68a", life: 1.2 });
            } else if (item.kind === "magnet") {
              s.magnetTimer = 5;
              setMagnetSec(5);
              arcadeSound.powerup();
              spawnBurst(item.x, podY, "#38bdf8", 14);
              s.popups.push({ x: item.x, y: podY - 20, text: "MAGNET!", color: "#38bdf8", life: 1.2 });
            } else {
              s.combo += 1;
              s.caught += 1;
              if (s.combo > s.maxCombo) s.maxCombo = s.combo;
              const comboMult = Math.min(4, 1 + Math.floor(s.combo / 4));
              const feverMult = s.feverTimer > 0 ? 2 : 1;
              const base = item.kind === "prism" ? 250 : 100;
              const pts = base * comboMult * feverMult;
              s.score += pts;
              s.flashColor = "amber";
              s.flashAlpha = 0.08;
              setScore(s.score);
              setCombo(s.combo);
              setMaxCombo(s.maxCombo);
              setCaughtCount(s.caught);
              spawnBurst(item.x, podY, item.kind === "prism" ? "#f4f4f5" : "#e5a93c", 10);
              s.popups.push({
                x: item.x,
                y: podY - 18,
                text: `+${pts}`,
                color: s.feverTimer > 0 ? "#fde68a" : "#e5a93c",
                life: 1,
              });
              if (s.combo > 1 && s.combo % 4 === 0) arcadeSound.combo(comboMult);
              else arcadeSound.score();
            }
            continue;
          }

          if (item.y - item.radius <= s.height + 16) nextItems.push(item);
        }
        s.items = nextItems;

        s.particles = s.particles
          .map((p) => ({
            ...p,
            x: p.x + p.vx * dt,
            y: p.y + p.vy * dt,
            life: p.life - dt * 2.2,
          }))
          .filter((p) => p.life > 0);

        s.popups = s.popups
          .map((p) => ({ ...p, y: p.y - 46 * dt, life: p.life - dt * 1.4 }))
          .filter((p) => p.life > 0);

        if (s.flashAlpha > 0) s.flashAlpha = Math.max(0, s.flashAlpha - dt * 1.2);
      }

      drawStatic();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, onScoreSaved]);

  const localBest = getPersonalBest("star-drop", mode)?.score ?? 0;

  return (
    <div className="flex-1 min-h-0 flex flex-col max-w-2xl w-full mx-auto px-3 sm:px-6 py-2.5 gap-2.5">
      {/* HUD */}
      <div className="shrink-0 grid grid-cols-3 items-center bg-[#111113] border border-[#27272a] rounded-xl px-3.5 py-2">
        <div>
          <p className="text-[11px] text-[#a1a1aa]">Score</p>
          <p
            className="text-lg font-bold tabular-nums text-[#f4f4f5]"
            style={{ fontFamily: "var(--font-arcade-mono)" }}
          >
            {score.toLocaleString()}
          </p>
        </div>

        <div className="text-center">
          <div className="flex items-center justify-center gap-1.5">
            {feverSec > 0 && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#e5a93c]/20 text-[#fde68a] text-[10px] font-bold">
                <Zap size={10} /> 2× {feverSec}s
              </span>
            )}
            {magnetSec > 0 && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[10px] font-bold">
                <Magnet size={10} /> {magnetSec}s
              </span>
            )}
            {feverSec === 0 && magnetSec === 0 && (
              <span className="text-[11px] text-[#a1a1aa]">Combo</span>
            )}
          </div>
          <p
            className="text-lg font-bold tabular-nums text-[#e5a93c]"
            style={{ fontFamily: "var(--font-arcade-mono)" }}
          >
            {combo}x
          </p>
        </div>

        <div className="flex items-center justify-end gap-1">
          {mode === "timed" ? (
            <div className="text-right">
              <span className="text-[11px] text-[#a1a1aa] block">Time</span>
              <span
                className={`text-lg font-bold tabular-nums ${
                  timeLeft <= 10 ? "text-red-400" : "text-[#f4f4f5]"
                }`}
                style={{ fontFamily: "var(--font-arcade-mono)" }}
              >
                {timeLeft}s
              </span>
            </div>
          ) : (
            [0, 1, 2].map((i) => (
              <Heart
                key={i}
                size={18}
                className={i < lives ? "text-[#e5a93c] fill-[#e5a93c]" : "text-[#27272a]"}
              />
            ))
          )}
        </div>
      </div>

      {/* Arena Canvas */}
      <div
        ref={containerRef}
        className="relative flex-1 min-h-[240px] rounded-xl border border-[#27272a] bg-[#09090b] overflow-hidden"
      >
        <canvas ref={canvasRef} className="block w-full h-full" />

        <CountdownOverlay
          active={phase === "countdown"}
          label={mode === "timed" ? "60s Score Rush" : "Survival Mode"}
          onComplete={() => setPhase("playing")}
        />

        {phase === "ready" && (
          <div className="absolute inset-0 bg-[#09090b]/92 flex flex-col items-center justify-center p-5 text-center space-y-4">
            <div className="space-y-1.5">
              <h2
                className="text-2xl font-bold text-[#f4f4f5]"
                style={{ fontFamily: "var(--font-arcade-display)" }}
              >
                Star Drop
              </h2>
              <p className="text-xs sm:text-sm text-[#a1a1aa] max-w-xs">
                Catch amber crystals, Star Fever (2×), and Magnet cores. Avoid red meteors.
              </p>
              {localBest > 0 && (
                <p
                  className="text-xs text-[#e5a93c] tabular-nums pt-1"
                  style={{ fontFamily: "var(--font-arcade-mono)" }}
                >
                  Personal Best: {localBest.toLocaleString()} pts
                </p>
              )}
            </div>

            <div className="w-full max-w-xs grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => beginCountdown("timed")}
                className="h-12 px-3 rounded-xl bg-[#f4f4f5] text-[#09090b] font-semibold text-sm inline-flex items-center justify-center gap-1.5"
              >
                <Play size={15} fill="currentColor" />
                <span>60s Rush</span>
              </button>
              <button
                type="button"
                onClick={() => beginCountdown("endless")}
                className="h-12 px-3 rounded-xl bg-[#18181b] border border-[#27272a] hover:border-[#e5a93c] text-[#f4f4f5] font-semibold text-sm inline-flex items-center justify-center gap-1.5"
              >
                <Heart size={15} className="text-[#e5a93c]" />
                <span>Survival</span>
              </button>
            </div>
          </div>
        )}

        {phase === "gameover" && (
          <div className="absolute inset-0 bg-[#09090b]/95 flex flex-col items-center justify-center p-5 text-center overflow-y-auto">
            <div className="w-full max-w-xs space-y-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-[#a1a1aa]">
                  {mode === "timed" ? "60s Rush Complete" : "Run Ended"}
                </p>
                <p
                  className="text-3xl font-bold tabular-nums text-[#f4f4f5] mt-1"
                  style={{ fontFamily: "var(--font-arcade-mono)" }}
                >
                  {score.toLocaleString()} pts
                </p>
                {isNewBest && (
                  <p className="text-xs font-medium text-[#e5a93c] mt-1">
                    New Personal Best
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs bg-[#111113] border border-[#27272a] rounded-xl p-3">
                <div>
                  <span className="text-[#a1a1aa] block">Caught</span>
                  <span
                    className="text-[#f4f4f5] font-semibold tabular-nums"
                    style={{ fontFamily: "var(--font-arcade-mono)" }}
                  >
                    {caughtCount}
                  </span>
                </div>
                <div>
                  <span className="text-[#a1a1aa] block">Max Combo</span>
                  <span
                    className="text-[#e5a93c] font-semibold tabular-nums"
                    style={{ fontFamily: "var(--font-arcade-mono)" }}
                  >
                    {maxCombo}x
                  </span>
                </div>
              </div>

              <ScoreSubmitBar
                gameSlug="star-drop"
                mode={mode}
                score={score}
                meta={{ caught: caughtCount, max_combo: maxCombo }}
              />

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPhase("ready")}
                  className="h-12 rounded-xl bg-[#18181b] border border-[#27272a] text-sm font-medium text-[#f4f4f5]"
                >
                  Modes
                </button>
                <button
                  type="button"
                  onClick={() => beginCountdown(mode)}
                  className="h-12 rounded-xl bg-[#f4f4f5] text-[#09090b] font-semibold text-sm inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCcw size={15} />
                  <span>Again</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Console D-Pad Controls */}
      <div className="shrink-0 grid grid-cols-2 gap-3 pb-1">
        <button
          type="button"
          aria-label="Move Left"
          onPointerDown={(e) => {
            e.preventDefault();
            inputRef.current.left = true;
          }}
          onPointerUp={() => {
            inputRef.current.left = false;
          }}
          onPointerLeave={() => {
            inputRef.current.left = false;
          }}
          onPointerCancel={() => {
            inputRef.current.left = false;
          }}
          className="h-[68px] sm:h-[60px] rounded-xl bg-[#111113] active:bg-[#27272a] border border-[#27272a] active:border-[#e5a93c] flex items-center justify-center gap-2 text-[#f4f4f5] font-semibold select-none touch-none transition-colors"
        >
          <ChevronLeft size={26} />
          <span className="text-sm">LEFT</span>
        </button>

        <button
          type="button"
          aria-label="Move Right"
          onPointerDown={(e) => {
            e.preventDefault();
            inputRef.current.right = true;
          }}
          onPointerUp={() => {
            inputRef.current.right = false;
          }}
          onPointerLeave={() => {
            inputRef.current.right = false;
          }}
          onPointerCancel={() => {
            inputRef.current.right = false;
          }}
          className="h-[68px] sm:h-[60px] rounded-xl bg-[#111113] active:bg-[#27272a] border border-[#27272a] active:border-[#e5a93c] flex items-center justify-center gap-2 text-[#f4f4f5] font-semibold select-none touch-none transition-colors"
        >
          <span className="text-sm">RIGHT</span>
          <ChevronRight size={26} />
        </button>
      </div>
    </div>
  );
}
