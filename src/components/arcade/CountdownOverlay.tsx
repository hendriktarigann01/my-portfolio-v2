"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { arcadeSound } from "@/lib/arcade/sound";

interface CountdownOverlayProps {
  active: boolean;
  onComplete: () => void;
  label?: string;
}

const STEPS = ["3", "2", "1", "GO!"];

function CountdownRunner({
  onComplete,
  label,
}: {
  onComplete: () => void;
  label?: string;
}) {
  const [stepIdx, setStepIdx] = useState(0);
  const numRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    let current = 0;
    arcadeSound.countdown(false);

    const interval = setInterval(() => {
      current += 1;
      if (current < STEPS.length) {
        setStepIdx(current);
        arcadeSound.countdown(current === STEPS.length - 1);
      } else {
        clearInterval(interval);
        onCompleteRef.current();
      }
    }, 620);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!numRef.current) return;
    gsap.fromTo(
      numRef.current,
      { scale: 1.85, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.35, ease: "back.out(1.7)" }
    );
  }, [stepIdx]);

  const text = STEPS[stepIdx] ?? "GO!";
  const isGo = text === "GO!";

  return (
    <div className="absolute inset-0 z-40 bg-[#09090b]/92 flex flex-col items-center justify-center p-6 text-center select-none">
      {label && (
        <p
          className="text-xs uppercase tracking-[0.25em] text-[#a1a1aa] mb-3"
          style={{ fontFamily: "var(--font-arcade-mono)" }}
        >
          {label}
        </p>
      )}
      <div
        ref={numRef}
        className={`text-6xl sm:text-7xl font-bold tracking-tight ${
          isGo ? "text-[#e5a93c]" : "text-[#f4f4f5]"
        }`}
        style={{ fontFamily: "var(--font-arcade-display)" }}
      >
        {text}
      </div>
    </div>
  );
}

export function CountdownOverlay({ active, onComplete, label }: CountdownOverlayProps) {
  if (!active) return null;
  return <CountdownRunner onComplete={onComplete} label={label} />;
}
