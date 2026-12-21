"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getArcadeGame } from "@/lib/arcade/games";
import { setLastPlayed } from "@/lib/arcade/storage";
import type { BgmTrack } from "@/lib/arcade/sound";
import { ArcadeShell } from "@/components/arcade/ArcadeShell";
import { LeaderboardSheet } from "@/components/arcade/LeaderboardSheet";

const GameLoading = () => (
  <div className="flex-1 flex items-center justify-center text-sm text-[#a1a1aa]">
    Loading game...
  </div>
);

const StarDropGame = dynamic(() => import("@/components/arcade/games/StarDropGame"), {
  ssr: false,
  loading: GameLoading,
});
const SpinForgeGame = dynamic(() => import("@/components/arcade/games/SpinForgeGame"), {
  ssr: false,
  loading: GameLoading,
});
const MindArenaGame = dynamic(() => import("@/components/arcade/games/MindArenaGame"), {
  ssr: false,
  loading: GameLoading,
});
const DecibelRushGame = dynamic(() => import("@/components/arcade/games/DecibelRushGame"), {
  ssr: false,
  loading: GameLoading,
});
const CipherFlipGame = dynamic(() => import("@/components/arcade/games/CipherFlipGame"), {
  ssr: false,
  loading: GameLoading,
});
const MoleBlitzGame = dynamic(() => import("@/components/arcade/games/MoleBlitzGame"), {
  ssr: false,
  loading: GameLoading,
});
const ShardPuzzleGame = dynamic(() => import("@/components/arcade/games/ShardPuzzleGame"), {
  ssr: false,
  loading: GameLoading,
});

function getBgmTrackForGame(slug: string): BgmTrack | undefined {
  switch (slug) {
    case "star-drop":
    case "mole-blitz":
      return "action";
    case "mind-arena":
    case "cipher-flip":
    case "shard-puzzle":
    case "spin-forge":
      return "mind";
    case "decibel-rush":
    default:
      // Keep mic input clean without speaker BGM interference
      return undefined;
  }
}

export default function ArcadeGameRunnerPage() {
  const params = useParams<{ slug: string }>();
  const slug = typeof params?.slug === "string" ? params.slug : "";
  const game = getArcadeGame(slug);

  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [activeMode, setActiveMode] = useState<string | null>(null);

  useEffect(() => {
    if (game) {
      setLastPlayed(game.slug);
    }
  }, [game]);

  const resolvedMode = activeMode ?? game?.modes[0]?.id ?? "default";

  if (!game) {
    return (
      <div className="min-h-dvh bg-[#09090b] text-[#f4f4f5] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <h1
          className="text-2xl font-bold"
          style={{ fontFamily: "var(--font-arcade-display)" }}
        >
          Game Not Found
        </h1>
        <Link
          href="/lab/arcade"
          className="h-11 px-5 rounded-xl bg-[#f4f4f5] text-[#09090b] font-semibold text-sm inline-flex items-center"
        >
          Back to Arcade
        </Link>
      </div>
    );
  }

  const lockTouch = game.slug !== "spin-forge";

  const renderGame = () => {
    switch (game.slug) {
      case "star-drop":
        return <StarDropGame onModeChange={setActiveMode} />;
      case "spin-forge":
        return <SpinForgeGame />;
      case "mind-arena":
        return <MindArenaGame onModeChange={setActiveMode} />;
      case "decibel-rush":
        return <DecibelRushGame />;
      case "cipher-flip":
        return <CipherFlipGame onModeChange={setActiveMode} />;
      case "mole-blitz":
        return <MoleBlitzGame />;
      case "shard-puzzle":
        return <ShardPuzzleGame onModeChange={setActiveMode} />;
    }
  };

  return (
    <ArcadeShell
      title={game.title}
      controlsHint={game.controlsHint}
      hasLeaderboard={game.hasLeaderboard}
      onOpenLeaderboard={() => setLeaderboardOpen(true)}
      lockTouch={lockTouch}
      bgmTrack={getBgmTrackForGame(game.slug)}
    >
      {renderGame()}

      {game.hasLeaderboard && (
        <LeaderboardSheet
          open={leaderboardOpen}
          onClose={() => setLeaderboardOpen(false)}
          gameSlug={game.slug}
          gameTitle={game.title}
          modes={game.modes}
          activeMode={resolvedMode}
          scoreUnit={game.scoreUnit}
        />
      )}
    </ArcadeShell>
  );
}
