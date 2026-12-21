"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { arcadeSound } from "@/lib/arcade/sound";

interface ConsoleBootIntroProps {
  onComplete: () => void;
}

const LETTERS = ["A", "R", "C", "A", "D", "E"];

export function ConsoleBootIntro({ onComplete }: ConsoleBootIntroProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const flareRef = useRef<HTMLDivElement | null>(null);
  const ringOuterRef = useRef<SVGCircleElement | null>(null);
  const ringInnerRef = useRef<SVGCircleElement | null>(null);
  const scanLineRef = useRef<HTMLDivElement | null>(null);
  const padRef = useRef<SVGSVGElement | null>(null);
  const lettersRef = useRef<HTMLDivElement | null>(null);
  const lineLeftRef = useRef<HTMLDivElement | null>(null);
  const lineRightRef = useRef<HTMLDivElement | null>(null);
  const subRef = useRef<HTMLParagraphElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const doneRef = useRef(false);

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onComplete();
  };

  useEffect(() => {
    arcadeSound.bootChime();

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          finish();
        },
      });

      const paths = padRef.current?.querySelectorAll(".boot-stroke") ?? [];
      paths.forEach((p) => {
        const el = p as SVGGeometryElement;
        if (typeof el.getTotalLength === "function") {
          const len = el.getTotalLength();
          gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
        }
      });

      const outerLen = ringOuterRef.current?.getTotalLength() ?? 560;
      const innerLen = ringInnerRef.current?.getTotalLength() ?? 420;
      gsap.set(ringOuterRef.current, {
        strokeDasharray: outerLen,
        strokeDashoffset: outerLen,
        rotation: -90,
        transformOrigin: "50% 50%",
      });
      gsap.set(ringInnerRef.current, {
        strokeDasharray: innerLen,
        strokeDashoffset: innerLen,
        rotation: 90,
        transformOrigin: "50% 50%",
      });

      gsap.set(flareRef.current, { scale: 0.2, opacity: 0 });
      gsap.set(scanLineRef.current, { scaleX: 0, opacity: 0, transformOrigin: "center" });
      gsap.set(padRef.current, { scale: 0.8, opacity: 0 });
      gsap.set(lettersRef.current?.children ?? [], {
        y: 28,
        opacity: 0,
        scale: 0.88,
      });
      gsap.set([lineLeftRef.current, lineRightRef.current], {
        scaleX: 0,
        opacity: 0,
      });
      gsap.set(subRef.current, { y: 10, opacity: 0 });
      gsap.set(barRef.current, { scaleX: 0, transformOrigin: "left center" });

      // Phase 1: Horizon scan & ambient flare ignition (0.0s - 0.9s)
      tl.to(scanLineRef.current, {
        scaleX: 1,
        opacity: 0.85,
        duration: 0.55,
        ease: "expo.out",
      })
        .to(
          scanLineRef.current,
          {
            opacity: 0,
            duration: 0.4,
            ease: "power2.out",
          },
          0.5
        )
        .to(
          flareRef.current,
          {
            scale: 1.25,
            opacity: 0.48,
            duration: 1.1,
            ease: "power3.out",
          },
          0.18
        )
        // Phase 2: Dual orbital rings + controller emblem draw (0.25s - 1.5s)
        .to(
          ringOuterRef.current,
          {
            strokeDashoffset: 0,
            rotation: 45,
            duration: 1.15,
            ease: "expo.inOut",
          },
          0.25
        )
        .to(
          ringInnerRef.current,
          {
            strokeDashoffset: 0,
            rotation: -45,
            duration: 1.05,
            ease: "expo.inOut",
          },
          0.35
        )
        .to(
          padRef.current,
          {
            scale: 1,
            opacity: 1,
            duration: 0.45,
            ease: "back.out(1.6)",
          },
          0.42
        )
        .to(
          paths,
          {
            strokeDashoffset: 0,
            duration: 0.75,
            stagger: 0.08,
            ease: "power2.inOut",
          },
          0.48
        )
        // Phase 3: Kinetic typography + framing hairlines (1.05s - 2.1s)
        .to(
          lettersRef.current?.children ?? [],
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.55,
            stagger: 0.055,
            ease: "expo.out",
          },
          1.05
        )
        .to(
          lettersRef.current,
          {
            letterSpacing: "0.3em",
            duration: 0.9,
            ease: "power2.out",
          },
          1.25
        )
        .to(
          [lineLeftRef.current, lineRightRef.current],
          {
            scaleX: 1,
            opacity: 1,
            duration: 0.55,
            ease: "expo.out",
          },
          1.35
        )
        .to(
          subRef.current,
          {
            y: 0,
            opacity: 1,
            duration: 0.45,
            ease: "power2.out",
          },
          1.5
        )
        // Phase 4: Console system sweep & clean zoom-dissolve reveal (1.65s - 3.35s)
        .to(
          barRef.current,
          {
            scaleX: 1,
            duration: 1.15,
            ease: "power2.inOut",
          },
          1.65
        )
        .to(
          flareRef.current,
          {
            scale: 1.6,
            opacity: 0.65,
            duration: 0.45,
            ease: "power2.in",
          },
          2.75
        )
        .to(
          rootRef.current,
          {
            opacity: 0,
            scale: 1.05,
            duration: 0.5,
            ease: "power3.inOut",
          },
          2.9
        );
    }, rootRef);

    const onKey = () => handleSkip();
    window.addEventListener("keydown", onKey, { once: true });

    return () => {
      window.removeEventListener("keydown", onKey);
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSkip = () => {
    if (doneRef.current) return;
    arcadeSound.click();
    arcadeSound.startBgm("hub");
    gsap.to(rootRef.current, {
      opacity: 0,
      duration: 0.2,
      onComplete: finish,
    });
  };

  return (
    <div
      ref={rootRef}
      onPointerDown={handleSkip}
      role="button"
      tabIndex={0}
      aria-label="Skip console boot animation"
      className="fixed inset-0 z-50 bg-[#09090b] text-[#f4f4f5] flex flex-col items-center justify-center p-6 select-none cursor-pointer overflow-hidden"
    >
      {/* Horizon Scan Line */}
      <div
        ref={scanLineRef}
        aria-hidden="true"
        className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px pointer-events-none"
        style={{
          background:
            "linear-gradient(90deg, rgba(229,169,60,0) 0%, rgba(229,169,60,0.85) 50%, rgba(229,169,60,0) 100%)",
        }}
      />

      {/* Ambient Radial Flare */}
      <div
        ref={flareRef}
        aria-hidden="true"
        className="absolute w-80 h-80 sm:w-[460px] sm:h-[460px] rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(circle, rgba(229,169,60,0.34) 0%, rgba(229,169,60,0.08) 42%, rgba(9,9,11,0) 72%)",
        }}
      />

      {/* Orbital Rings + Controller Emblem */}
      <div className="relative w-36 h-36 sm:w-44 sm:h-44 flex items-center justify-center mb-4">
        <svg
          width="176"
          height="176"
          viewBox="0 0 176 176"
          fill="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full"
        >
          <circle
            ref={ringOuterRef}
            cx="88"
            cy="88"
            r="82"
            stroke="rgba(244,244,245,0.18)"
            strokeWidth="1"
          />
          <circle
            ref={ringInnerRef}
            cx="88"
            cy="88"
            r="64"
            stroke="rgba(229,169,60,0.45)"
            strokeWidth="1.25"
          />
        </svg>

        <svg
          ref={padRef}
          width="60"
          height="60"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-[#e5a93c] relative z-10"
        >
          <rect
            className="boot-stroke"
            x="2"
            y="5"
            width="20"
            height="14"
            rx="3"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path
            className="boot-stroke"
            d="M7 10v4M5 12h4"
            stroke="#f4f4f5"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle className="boot-stroke" cx="15.5" cy="11" r="1.2" stroke="currentColor" strokeWidth="1.4" />
          <circle className="boot-stroke" cx="18" cy="13.5" r="1.2" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      </div>

      {/* Kinetic Title with Framing Hairlines */}
      <div className="flex items-center gap-3 sm:gap-4 relative z-10">
        <div
          ref={lineLeftRef}
          className="hidden sm:block w-10 h-px bg-[#e5a93c]/70 origin-right"
        />
        <div
          ref={lettersRef}
          className="flex items-center gap-2 sm:gap-3 text-3xl sm:text-5xl font-bold tracking-[0.2em] text-[#f4f4f5]"
          style={{ fontFamily: "var(--font-arcade-display)" }}
        >
          {LETTERS.map((ch, i) => (
            <span key={i} className="inline-block">
              {ch}
            </span>
          ))}
        </div>
        <div
          ref={lineRightRef}
          className="hidden sm:block w-10 h-px bg-[#e5a93c]/70 origin-left"
        />
      </div>

      <p
        ref={subRef}
        className="mt-3 text-[11px] sm:text-xs uppercase tracking-[0.26em] text-[#a1a1aa] relative z-10"
        style={{ fontFamily: "var(--font-arcade-mono)" }}
      >
        Console System | 7 Titles Ready
      </p>

      {/* Progress Sweep */}
      <div className="w-52 sm:w-72 h-0.5 bg-[#27272a] rounded-full overflow-hidden mt-7 relative z-10">
        <div ref={barRef} className="h-full w-full bg-[#e5a93c]" />
      </div>

      <span
        className="absolute bottom-7 text-[11px] text-[#52525b] tracking-widest"
        style={{ fontFamily: "var(--font-arcade-mono)" }}
      >
        TAP TO SKIP
      </span>
    </div>
  );
}
