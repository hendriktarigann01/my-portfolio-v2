"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import gsap from "gsap";
import { Mic, MicOff, RotateCcw, Flame } from "lucide-react";
import { arcadeSound } from "@/lib/arcade/sound";
import { savePersonalBest, getPersonalBest } from "@/lib/arcade/storage";
import { ScoreSubmitBar } from "@/components/arcade/LeaderboardSheet";
import { CountdownOverlay } from "@/components/arcade/CountdownOverlay";

const ROUND_SECONDS = 8;

function getSonicTier(db: number): { label: string; hot: boolean } {
  if (db >= 95) return { label: "OVERDRIVE", hot: true };
  if (db >= 85) return { label: "SUPERSONIC", hot: true };
  if (db >= 70) return { label: "SURGE", hot: false };
  if (db >= 50) return { label: "SPARK", hot: false };
  return { label: "IDLE", hot: false };
}

export default function DecibelRushGame({
  onScoreSaved,
}: {
  onScoreSaved?: () => void;
}) {
  const [phase, setPhase] = useState<"ready" | "countdown" | "active" | "done" | "error">("ready");
  const [errorMsg, setErrorMsg] = useState("");
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [currentDb, setCurrentDb] = useState(30);
  const [peakDb, setPeakDb] = useState(30);
  const [score, setScore] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number>(0);

  const cleanupMic = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
  }, []);

  useEffect(() => {
    return () => cleanupMic();
  }, [cleanupMic]);

  const requestMicAndCountdown = async () => {
    arcadeSound.click();
    cleanupMic();
    setErrorMsg("");

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setErrorMsg("Your browser does not support microphone capture.");
      setPhase("error");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      streamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        setErrorMsg("Web Audio API is unavailable on this device.");
        setPhase("error");
        cleanupMic();
        return;
      }

      const ctx = new AudioCtx();
      if (ctx.state === "suspended") {
        await ctx.resume();
      }
      audioCtxRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.55;
      source.connect(analyser);
      analyserRef.current = analyser;

      setScore(0);
      setPeakDb(30);
      setCurrentDb(30);
      setTimeLeft(ROUND_SECONDS);
      setIsNewBest(false);
      setPhase("countdown");
    } catch {
      cleanupMic();
      setErrorMsg(
        "Microphone access was denied or unavailable. Please allow mic permission in your browser settings and try again."
      );
      setPhase("error");
    }
  };

  const beginListeningLoop = useCallback(() => {
    const analyser = analyserRef.current;
    if (!analyser) {
      setPhase("error");
      setErrorMsg("Microphone stream lost. Please try again.");
      return;
    }

    setPhase("active");
    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    const startTs = performance.now();
    let lastTick = startTs;
    let totalEnergy = 0;
    let maxDbSeen = 30;

    const loop = (now: number) => {
      const dt = Math.min((now - lastTick) / 1000, 0.05);
      lastTick = now;
      const elapsed = (now - startTs) / 1000;
      const remaining = Math.max(0, ROUND_SECONDS - elapsed);

      analyser.getByteTimeDomainData(dataArray);
      let sumSq = 0;
      for (let i = 0; i < dataArray.length; i++) {
        const norm = (dataArray[i] - 128) / 128;
        sumSq += norm * norm;
      }
      const rms = Math.sqrt(sumSq / dataArray.length);
      const db = Math.min(115, Math.max(30, Math.round(30 + Math.min(rms * 195, 85))));
      if (db > maxDbSeen) maxDbSeen = db;

      if (db > 45) {
        const tierMult = db >= 95 ? 1.5 : db >= 85 ? 1.25 : 1;
        totalEnergy += (db - 40) * dt * 24 * tierMult;
      }

      setCurrentDb(db);
      setPeakDb(maxDbSeen);
      setTimeLeft(Number(remaining.toFixed(1)));
      setScore(Math.round(totalEnergy));

      // Subtle GSAP reactor shake above 85 dB
      if (cardRef.current && db >= 85) {
        gsap.set(cardRef.current, {
          x: (Math.random() - 0.5) * 4,
          y: (Math.random() - 0.5) * 4,
        });
      } else if (cardRef.current) {
        gsap.set(cardRef.current, { x: 0, y: 0 });
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const cctx = canvas.getContext("2d");
        if (cctx) {
          const w = canvas.width;
          const h = canvas.height;
          cctx.fillStyle = "#09090b";
          cctx.fillRect(0, 0, w, h);

          const bars = 28;
          const gap = 4;
          const barW = (w - gap * (bars - 1)) / bars;
          const level = (db - 30) / 85;
          for (let b = 0; b < bars; b++) {
            const jitter = 0.45 + 0.55 * Math.sin(now * 0.018 + b * 0.6);
            const bh = Math.max(6, level * jitter * (h - 16));
            const x = b * (barW + gap);
            const y = (h - bh) / 2;
            cctx.fillStyle = db >= 95 ? "#fde68a" : db >= 80 ? "#e5a93c" : "#f4f4f5";
            cctx.fillRect(x, y, barW, bh);
          }
        }
      }

      if (remaining <= 0) {
        if (cardRef.current) gsap.set(cardRef.current, { x: 0, y: 0 });
        const finalScore = Math.round(totalEnergy);
        cleanupMic();
        const best = savePersonalBest("decibel-rush", "default", finalScore);
        setIsNewBest(best);
        setPhase("done");
        arcadeSound.win();
        onScoreSaved?.();
        return;
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
  }, [cleanupMic, onScoreSaved]);

  const localBest = getPersonalBest("decibel-rush", "default")?.score ?? 0;
  const meterPct = Math.round(((currentDb - 30) / 85) * 100);
  const tier = getSonicTier(currentDb);
  const peakTier = getSonicTier(peakDb);

  return (
    <div className="relative flex-1 w-full max-w-md mx-auto px-4 py-5 flex flex-col justify-center">
      <CountdownOverlay
        active={phase === "countdown"}
        label="Get Ready to Shout"
        onComplete={beginListeningLoop}
      />

      <div
        ref={cardRef}
        className="bg-[#111113] border border-[#27272a] rounded-xl p-5 space-y-5"
      >
        {phase === "ready" && (
          <div className="text-center space-y-4 py-4">
            <Mic size={36} className="mx-auto text-[#e5a93c]" />
            <div className="space-y-1.5">
              <h2
                className="text-2xl font-bold text-[#f4f4f5]"
                style={{ fontFamily: "var(--font-arcade-display)" }}
              >
                Decibel Rush
              </h2>
              <p className="text-sm text-[#a1a1aa]">
                Microphone required. Push past 85 dB Supersonic &amp; 95 dB Overdrive for bonus energy!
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
            <button
              type="button"
              onClick={requestMicAndCountdown}
              className="w-full h-12 rounded-xl bg-[#f4f4f5] text-[#09090b] font-semibold text-sm inline-flex items-center justify-center gap-2"
            >
              <Mic size={16} />
              <span>Enable Mic &amp; Start</span>
            </button>
          </div>
        )}

        {phase === "error" && (
          <div className="text-center space-y-4 py-4">
            <MicOff size={34} className="mx-auto text-red-400" />
            <div className="space-y-1.5">
              <h2
                className="text-xl font-bold text-[#f4f4f5]"
                style={{ fontFamily: "var(--font-arcade-display)" }}
              >
                Microphone Required
              </h2>
              <p className="text-sm text-[#a1a1aa] leading-relaxed">{errorMsg}</p>
            </div>
            <button
              type="button"
              onClick={requestMicAndCountdown}
              className="w-full h-12 rounded-xl bg-[#f4f4f5] text-[#09090b] font-semibold text-sm inline-flex items-center justify-center gap-2"
            >
              <RotateCcw size={16} />
              <span>Try Again</span>
            </button>
          </div>
        )}

        {phase === "active" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs text-[#a1a1aa] block">Sonic Score</span>
                <span
                  className="text-2xl font-bold tabular-nums text-[#f4f4f5]"
                  style={{ fontFamily: "var(--font-arcade-mono)" }}
                >
                  {score.toLocaleString()}
                </span>
              </div>
              <div className="text-center">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold border ${
                    tier.hot
                      ? "bg-[#e5a93c]/20 border-[#e5a93c] text-[#fde68a]"
                      : "bg-[#18181b] border-[#27272a] text-[#a1a1aa]"
                  }`}
                  style={{ fontFamily: "var(--font-arcade-mono)" }}
                >
                  {tier.hot && <Flame size={12} />}
                  {tier.label}
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs text-[#a1a1aa] block">Time Left</span>
                <span
                  className="text-2xl font-bold tabular-nums text-[#e5a93c]"
                  style={{ fontFamily: "var(--font-arcade-mono)" }}
                >
                  {timeLeft.toFixed(1)}s
                </span>
              </div>
            </div>

            <canvas
              ref={canvasRef}
              width={360}
              height={140}
              className="w-full h-36 rounded-xl border border-[#27272a] bg-[#09090b]"
            />

            <div className="space-y-1.5">
              <div
                className="flex justify-between text-xs tabular-nums"
                style={{ fontFamily: "var(--font-arcade-mono)" }}
              >
                <span className="text-[#a1a1aa]">Live: {currentDb} dB</span>
                <span className="text-[#e5a93c]">Peak: {peakDb} dB</span>
              </div>
              <div className="h-3 w-full rounded-full bg-[#09090b] border border-[#27272a] overflow-hidden">
                <div
                  className="h-full bg-[#e5a93c] transition-all duration-75"
                  style={{ width: `${meterPct}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {phase === "done" && (
          <div className="text-center space-y-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#a1a1aa]">
                Tier: {peakTier.label}
              </p>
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

            <div className="bg-[#09090b] border border-[#27272a] rounded-xl p-3 flex items-center justify-between text-sm">
              <span className="text-[#a1a1aa]">Peak Decibels</span>
              <span
                className="text-[#e5a93c] font-semibold tabular-nums"
                style={{ fontFamily: "var(--font-arcade-mono)" }}
              >
                {peakDb} dB
              </span>
            </div>

            <ScoreSubmitBar
              gameSlug="decibel-rush"
              mode="default"
              score={score}
              meta={{ peak_db: peakDb, tier: peakTier.label }}
            />

            <button
              type="button"
              onClick={requestMicAndCountdown}
              className="w-full h-12 rounded-xl bg-[#f4f4f5] text-[#09090b] font-semibold text-sm inline-flex items-center justify-center gap-2"
            >
              <RotateCcw size={16} />
              <span>Shout Again</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
