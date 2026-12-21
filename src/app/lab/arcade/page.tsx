"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import {
  ArrowLeft,
  Music,
  Play,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { ARCADE_GAMES, type ArcadeGenre, type ArcadeGameMeta } from "@/lib/arcade/games";
import { arcadeSound } from "@/lib/arcade/sound";
import {
  ARCADE_AVATARS,
  getBestAcrossModes,
  getLastPlayed,
  getPlayerAvatar,
  getPlayerName,
  setPlayerAvatar,
  setPlayerName,
  type ArcadeAvatarId,
} from "@/lib/arcade/storage";
import { LeaderboardSheet } from "@/components/arcade/LeaderboardSheet";
import { ConsoleBootIntro } from "@/components/arcade/ConsoleBootIntro";
import { ArcadeAvatar } from "@/components/arcade/ArcadeAvatar";

type GenreFilter = "All" | ArcadeGenre;

const FILTERS: { id: GenreFilter; label: string }[] = [
  { id: "All", label: "Games" },
  { id: "Action", label: "Action" },
  { id: "Mind", label: "Mind" },
  { id: "Utility", label: "Utility" },
];

function formatClock(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ArcadeHubPage() {
  const [showBoot, setShowBoot] = useState(true);
  const [filter, setFilter] = useState<GenreFilter>("All");
  const [selectedSlug, setSelectedSlug] = useState<ArcadeGameMeta["slug"]>("star-drop");
  const [sfxMuted, setSfxMuted] = useState<boolean>(() => arcadeSound.isMuted());
  const [bgmMuted, setBgmMuted] = useState<boolean>(() => arcadeSound.isBgmMuted());
  const [bests, setBests] = useState<Record<string, number>>({});
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);

  const [profileOpen, setProfileOpen] = useState(false);
  const [playerName, setLocalPlayerName] = useState<string>("");
  const [playerAvatar, setLocalAvatar] = useState<ArcadeAvatarId>("visor");
  const [clockText, setClockText] = useState<string>("");

  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const heroInfoRef = useRef<HTMLDivElement | null>(null);
  const activeTileRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const initTimer = setTimeout(() => {
      setClockText(formatClock());
      const last = getLastPlayed();
      if (last && ARCADE_GAMES.some((g) => g.slug === last)) {
        setSelectedSlug(last as ArcadeGameMeta["slug"]);
      }

      setLocalPlayerName(getPlayerName());
      setLocalAvatar(getPlayerAvatar());

      const map: Record<string, number> = {};
      for (const g of ARCADE_GAMES) {
        map[g.slug] = getBestAcrossModes(g.slug);
      }
      setBests(map);
    }, 0);

    const clockTimer = setInterval(() => {
      setClockText(formatClock());
    }, 30_000);

    arcadeSound.startBgm("hub");
    return () => {
      clearTimeout(initTimer);
      clearInterval(clockTimer);
      arcadeSound.stopBgm();
    };
  }, []);

  const filteredGames = useMemo(() => {
    if (filter === "All") return ARCADE_GAMES;
    return ARCADE_GAMES.filter((g) => g.genre === filter);
  }, [filter]);

  const selectedGame = useMemo(() => {
    return (
      filteredGames.find((g) => g.slug === selectedSlug) ??
      filteredGames[0] ??
      ARCADE_GAMES[0]
    );
  }, [filteredGames, selectedSlug]);

  useEffect(() => {
    if (bgImgRef.current) {
      gsap.fromTo(
        bgImgRef.current,
        { scale: 1.08, opacity: 0.35 },
        { scale: 1.02, opacity: 1, duration: 0.55, ease: "power3.out" }
      );
    }
    if (heroInfoRef.current) {
      gsap.fromTo(
        heroInfoRef.current,
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.38, ease: "power3.out" }
      );
    }
    activeTileRef.current?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [selectedGame.slug]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (leaderboardOpen || profileOpen || showBoot) return;
      const idx = filteredGames.findIndex((g) => g.slug === selectedGame.slug);
      if (idx < 0) return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        const next = filteredGames[(idx + 1) % filteredGames.length];
        setSelectedSlug(next.slug);
        arcadeSound.tick();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        const prev = filteredGames[(idx - 1 + filteredGames.length) % filteredGames.length];
        setSelectedSlug(prev.slug);
        arcadeSound.tick();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [filteredGames, selectedGame, leaderboardOpen, profileOpen, showBoot]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    arcadeSound.click();
    setPlayerName(playerName);
    setPlayerAvatar(playerAvatar);
    setProfileOpen(false);
  };

  const selectedBest = bests[selectedGame.slug] ?? 0;

  return (
    <div
      className="relative min-h-dvh w-full bg-[#09090b] text-[#f4f4f5] flex flex-col justify-between overflow-x-hidden pb-[env(safe-area-inset-bottom)]"
      style={{ fontFamily: "var(--font-body)" }}
    >
      {showBoot && <ConsoleBootIntro onComplete={() => setShowBoot(false)} />}

      {/* PS5 Full-Bleed Dynamic Background */}
      <div aria-hidden="true" className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <img
          ref={bgImgRef}
          key={selectedGame.slug}
          src={selectedGame.cover}
          alt=""
          className="w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(9,9,11,0.82) 0%, rgba(9,9,11,0.32) 40%, rgba(9,9,11,0.82) 72%, rgba(9,9,11,0.98) 100%)",
          }}
        />
        <div
          className="hidden lg:block absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(9,9,11,0.92) 0%, rgba(9,9,11,0.5) 45%, rgba(9,9,11,0.12) 100%)",
          }}
        />
      </div>

      {/* PS5 Top Navigation Bar */}
      <header className="relative z-10 h-14 px-4 sm:px-8 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 sm:gap-6 min-w-0">
          <Link
            href="/lab"
            onClick={() => arcadeSound.click()}
            className="inline-flex items-center gap-1.5 h-10 px-2 -ml-2 rounded-lg text-sm font-medium text-[#a1a1aa] hover:text-[#f4f4f5] transition-colors shrink-0"
          >
            <ArrowLeft size={16} />
            <span className="hidden sm:inline">Lab</span>
          </Link>

          <nav
            aria-label="Arcade Categories"
            className="flex items-center gap-3 sm:gap-5 overflow-x-auto no-scrollbar"
          >
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    arcadeSound.tick();
                    setFilter(f.id);
                  }}
                  className={`text-sm sm:text-base font-medium whitespace-nowrap transition-colors py-1 ${
                    active
                      ? "text-[#f4f4f5] font-semibold"
                      : "text-[#a1a1aa] hover:text-[#f4f4f5]"
                  }`}
                  style={{ fontFamily: "var(--font-arcade-display)" }}
                >
                  {f.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              arcadeSound.click();
              setBgmMuted(arcadeSound.toggleBgm());
            }}
            aria-label={bgmMuted ? "Unmute music" : "Mute music"}
            title={bgmMuted ? "Music Off" : "Music On"}
            className={`w-9 h-9 inline-flex items-center justify-center rounded-full hover:bg-white/10 transition-colors relative ${
              bgmMuted ? "text-[#71717a]" : "text-[#e5a93c]"
            }`}
          >
            <Music size={16} />
            {bgmMuted && <span className="absolute w-4 h-px bg-[#71717a] rotate-45" />}
          </button>

          <button
            type="button"
            onClick={() => setSfxMuted(arcadeSound.toggleMute())}
            aria-label={sfxMuted ? "Unmute sound effects" : "Mute sound effects"}
            title={sfxMuted ? "SFX Off" : "SFX On"}
            className="w-9 h-9 inline-flex items-center justify-center rounded-full text-[#d4d4d8] hover:text-[#f4f4f5] hover:bg-white/10 transition-colors"
          >
            {sfxMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>

          <button
            type="button"
            onClick={() => {
              arcadeSound.click();
              setProfileOpen(true);
            }}
            aria-label="Player Profile"
            className="h-9 pl-1.5 pr-2.5 rounded-full bg-white/10 hover:bg-white/15 flex items-center gap-1.5 text-xs text-[#f4f4f5] transition-colors"
          >
            <ArcadeAvatar id={playerAvatar} size={22} />
            <span className="max-w-18 truncate hidden sm:inline">
              {playerName || "Player"}
            </span>
          </button>

          {clockText && (
            <span
              className="hidden sm:inline text-sm text-[#e4e4e7] tabular-nums pl-1"
              style={{ fontFamily: "var(--font-arcade-mono)" }}
            >
              {clockText}
            </span>
          )}
        </div>
      </header>

      {/* PS5 Top Horizontal Square Game Tile Strip (select only, Play is in Play button) */}
      <section aria-label="Game Shelf" className="relative z-10 px-4 sm:px-8 pt-2">
        <div className="flex items-start gap-3.5 sm:gap-5 overflow-x-auto py-3 px-1 no-scrollbar">
          {filteredGames.map((game) => {
            const isSelected = game.slug === selectedGame.slug;
            return (
              <div key={game.slug} className="flex flex-col items-start shrink-0">
                <button
                  ref={isSelected ? activeTileRef : null}
                  type="button"
                  onClick={() => {
                    if (!isSelected) {
                      arcadeSound.tick();
                      setSelectedSlug(game.slug);
                    }
                  }}
                  aria-label={`Select ${game.title}`}
                  className={`relative overflow-hidden rounded-2xl bg-[#111113] transition-all duration-200 ${
                    isSelected
                      ? "w-24 h-24 sm:w-32 sm:h-32 ring-2 ring-[#f4f4f5] ring-offset-2 ring-offset-[#09090b]"
                      : "w-18.5 h-18.5 sm:w-24 sm:h-24 opacity-80 hover:opacity-100 border border-white/15"
                  }`}
                >
                  <img
                    src={game.cover}
                    alt={game.title}
                    className="w-full h-full object-cover block"
                  />
                </button>
                {isSelected && (
                  <span
                    className="mt-2 text-xs sm:text-sm font-medium text-[#f4f4f5] max-w-28 sm:max-w-36 truncate"
                    style={{ fontFamily: "var(--font-arcade-display)" }}
                  >
                    {game.title}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Lower PS5 Hero Spotlight + Bottom Activity Strip */}
      <main className="relative z-10 mt-auto px-4 sm:px-8 pt-8 pb-5 sm:pb-7 space-y-6">
        <div ref={heroInfoRef} className="max-w-xl space-y-3 sm:space-y-4">
          <div
            className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-[#d4d4d8]"
            style={{ fontFamily: "var(--font-arcade-mono)" }}
          >
            <span className="text-[#e5a93c] font-semibold uppercase tracking-wider">
              {selectedGame.genre}
            </span>
            <span className="text-[#52525b]">|</span>
            <span>{selectedGame.controlLabel}</span>
            <span className="text-[#52525b]">|</span>
            <span>
              {selectedGame.modes.length}{" "}
              {selectedGame.modes.length > 1 ? "Modes" : "Mode"}
            </span>
          </div>

          <h1
            className="text-3xl sm:text-5xl font-bold tracking-tight text-[#f4f4f5]"
            style={{ fontFamily: "var(--font-arcade-display)" }}
          >
            {selectedGame.title}
          </h1>

          <p className="text-sm sm:text-base text-[#d4d4d8] leading-relaxed line-clamp-2 sm:line-clamp-3">
            {selectedGame.description}
          </p>

          <div className="flex items-center gap-3 pt-1">
            <Link
              href={`/lab/arcade/${selectedGame.slug}`}
              onClick={() => arcadeSound.click()}
              className="min-w-36 sm:min-w-44 h-12 px-6 rounded-full bg-[#f4f4f5] hover:bg-white text-[#09090b] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Play size={16} fill="currentColor" />
              <span>Play</span>
            </Link>

            {selectedGame.hasLeaderboard && (
              <button
                type="button"
                onClick={() => {
                  arcadeSound.click();
                  setLeaderboardOpen(true);
                }}
                aria-label={`View ${selectedGame.title} leaderboard`}
                className="min-w-36 sm:min-w-44 h-12 px-6 rounded-full bg-[#18181b]/90 hover:bg-[#27272a] border border-white/15 text-[#f4f4f5] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Trophy size={16} className="text-[#e5a93c]" />
                <span>Ranks</span>
              </button>
            )}
          </div>
        </div>

        {/* PS5 Bottom Activity Cards */}
        <div className="flex lg:grid lg:grid-cols-3 gap-3 overflow-x-auto pb-1 no-scrollbar">
          <div className="min-w-56 lg:min-w-0 rounded-xl bg-[#111113]/90 border border-[#27272a] p-3.5 space-y-1">
            <span
              className="text-[11px] uppercase tracking-wider text-[#a1a1aa] block"
              style={{ fontFamily: "var(--font-arcade-mono)" }}
            >
              Available Modes
            </span>
            <p className="text-sm font-medium text-[#f4f4f5] truncate">
              {selectedGame.modes.map((m) => m.label).join(" / ")}
            </p>
          </div>

          <div className="min-w-52 lg:min-w-0 rounded-xl bg-[#111113]/90 border border-[#27272a] p-3.5 space-y-1">
            <span
              className="text-[11px] uppercase tracking-wider text-[#a1a1aa] block"
              style={{ fontFamily: "var(--font-arcade-mono)" }}
            >
              Personal Best
            </span>
            <p
              className="text-sm font-semibold text-[#e5a93c] tabular-nums"
              style={{ fontFamily: "var(--font-arcade-mono)" }}
            >
              {selectedGame.hasLeaderboard
                ? selectedBest > 0
                  ? `${selectedBest.toLocaleString()} ${selectedGame.scoreUnit}`
                  : "No record yet"
                : "Local Decision Tool"}
            </p>
          </div>

          {selectedGame.hasLeaderboard ? (
            <button
              type="button"
              onClick={() => {
                arcadeSound.click();
                setLeaderboardOpen(true);
              }}
              className="min-w-56 lg:min-w-0 text-left rounded-xl bg-[#111113]/90 hover:bg-[#18181b] border border-[#27272a] hover:border-[#e5a93c] p-3.5 space-y-1 transition-colors"
            >
              <span
                className="text-[11px] uppercase tracking-wider text-[#a1a1aa] block"
                style={{ fontFamily: "var(--font-arcade-mono)" }}
              >
                Global Leaderboard
              </span>
              <p className="text-sm font-medium text-[#f4f4f5]">
                View Top 3 Podium &amp; Ranks →
              </p>
            </button>
          ) : (
            <Link
              href={`/lab/arcade/${selectedGame.slug}`}
              onClick={() => arcadeSound.click()}
              className="min-w-56 lg:min-w-0 text-left rounded-xl bg-[#111113]/90 hover:bg-[#18181b] border border-[#27272a] hover:border-[#e5a93c] p-3.5 space-y-1 transition-colors"
            >
              <span
                className="text-[11px] uppercase tracking-wider text-[#a1a1aa] block"
                style={{ fontFamily: "var(--font-arcade-mono)" }}
              >
                Quick Launch
              </span>
              <p className="text-sm font-medium text-[#f4f4f5]">
                Open Custom Wheel Editor →
              </p>
            </Link>
          )}
        </div>
      </main>

      {/* Player Profile Modal */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-sm bg-[#111113] border border-[#27272a] rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2
                className="text-base font-semibold text-[#f4f4f5]"
                style={{ fontFamily: "var(--font-arcade-display)" }}
              >
                Player Profile
              </h2>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                aria-label="Close profile"
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#a1a1aa] hover:text-[#f4f4f5]"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-[#a1a1aa] block">Nickname</label>
              <input
                type="text"
                value={playerName}
                onChange={(e) => setLocalPlayerName(e.target.value)}
                maxLength={20}
                placeholder="Player (2-20 chars)"
                className="w-full h-11 px-3 rounded-lg bg-[#09090b] border border-[#27272a] focus:border-[#e5a93c] outline-none text-sm text-[#f4f4f5]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs text-[#a1a1aa] block">Console Avatar</label>
              <div className="grid grid-cols-3 gap-2">
                {ARCADE_AVATARS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => {
                      arcadeSound.tick();
                      setLocalAvatar(av.id);
                    }}
                    className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 text-xs transition-colors ${
                      playerAvatar === av.id
                        ? "bg-[#18181b] border-[#e5a93c] text-[#f4f4f5]"
                        : "bg-[#09090b] border-[#27272a] text-[#a1a1aa]"
                    }`}
                  >
                    <ArcadeAvatar id={av.id} size={28} />
                    <span>{av.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-11 rounded-lg bg-[#f4f4f5] text-[#09090b] font-semibold text-sm"
            >
              Save Profile
            </button>
          </form>
        </div>
      )}

      {selectedGame.hasLeaderboard && (
        <LeaderboardSheet
          open={leaderboardOpen}
          onClose={() => setLeaderboardOpen(false)}
          gameSlug={selectedGame.slug}
          gameTitle={selectedGame.title}
          modes={selectedGame.modes}
          activeMode={selectedGame.modes[0]?.id ?? "default"}
          scoreUnit={selectedGame.scoreUnit}
        />
      )}
    </div>
  );
}
