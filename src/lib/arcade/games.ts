export type ArcadeGenre = "Action" | "Mind" | "Utility";

export interface ArcadeModeOption {
  id: string;
  label: string;
}

export interface ArcadeGameMeta {
  slug:
    | "star-drop"
    | "spin-forge"
    | "mind-arena"
    | "decibel-rush"
    | "cipher-flip"
    | "mole-blitz"
    | "shard-puzzle";
  title: string;
  tagline: string;
  description: string;
  genre: ArcadeGenre;
  controlLabel: string;
  cover: string;
  hasLeaderboard: boolean;
  modes: ArcadeModeOption[];
  scoreUnit: string;
  controlsHint: string;
}

export const ARCADE_GAMES: ArcadeGameMeta[] = [
  {
    slug: "star-drop",
    title: "Star Drop",
    tagline: "Catch falling amber crystals, dodge meteors.",
    description:
      "Pilot a salvage pod across orbital lanes. Stack combo multipliers by catching energy crystals while evading jagged meteors.",
    genre: "Action",
    controlLabel: "D-Pad / Keys",
    cover: "/assets/arcade/covers/star-drop.webp",
    hasLeaderboard: true,
    modes: [
      { id: "timed", label: "60s Rush" },
      { id: "endless", label: "Survival" },
    ],
    scoreUnit: "pts",
    controlsHint: "Hold Left / Right D-Pad buttons on mobile, or Arrow Keys / A-D on keyboard.",
  },
  {
    slug: "spin-forge",
    title: "Spin Forge",
    tagline: "Custom wheel spinner for instant decisions.",
    description:
      "Add your own options, shuffle or sort the list, and spin the precision wheel with tactile audio ticks and winner removal.",
    genre: "Utility",
    controlLabel: "Tap / Edit",
    cover: "/assets/arcade/covers/spin-forge.webp",
    hasLeaderboard: false,
    modes: [{ id: "default", label: "Custom" }],
    scoreUnit: "",
    controlsHint: "Tap the center SPIN hub to roll the wheel. Edit options one per line below.",
  },
  {
    slug: "mind-arena",
    title: "Mind Arena",
    tagline: "Timed trivia across 3 themed arenas.",
    description:
      "Test your speed and accuracy across Brain Battle, Pop Culture Mania, or Mystery & Logic. Faster answers build higher streak multipliers.",
    genre: "Mind",
    controlLabel: "Tap Choice",
    cover: "/assets/arcade/covers/mind-arena.webp",
    hasLeaderboard: true,
    modes: [
      { id: "brain-battle", label: "Brain Battle" },
      { id: "pop-culture", label: "Pop Culture" },
      { id: "mystery-logic", label: "Mystery & Logic" },
    ],
    scoreUnit: "pts",
    controlsHint: "Choose a category, then tap the right answer before the 15-second bar runs out.",
  },
  {
    slug: "decibel-rush",
    title: "Decibel Rush",
    tagline: "Charge the sonic reactor using your voice.",
    description:
      "8-second microphone challenge powered by Web Audio analysis. Shout, clap, or roar to spike peak decibels and charge the core.",
    genre: "Action",
    controlLabel: "Mic Required",
    cover: "/assets/arcade/covers/decibel-rush.webp",
    hasLeaderboard: true,
    modes: [{ id: "default", label: "8s Burst" }],
    scoreUnit: "pts",
    controlsHint: "Tap Start & Allow Mic, then make as much sound as possible for 8 seconds.",
  },
  {
    slug: "cipher-flip",
    title: "Cipher Flip",
    tagline: "Match paired obsidian artifact glyphs.",
    description:
      "Flip carved tiles and clear the board in as few moves and seconds as possible. Consecutive matches trigger streak bonuses.",
    genre: "Mind",
    controlLabel: "Tap Cards",
    cover: "/assets/arcade/covers/cipher-flip.webp",
    hasLeaderboard: true,
    modes: [
      { id: "campaign", label: "2-Stage" },
      { id: "4x4", label: "4×4 Grid" },
    ],
    scoreUnit: "pts",
    controlsHint: "Tap any two cards to reveal their glyphs and match all pairs.",
  },
  {
    slug: "mole-blitz",
    title: "Mole Blitz",
    tagline: "Zero-delay 3×3 reflex strike challenge.",
    description:
      "Strike emerging cyber critters and golden targets before they retract. Avoid spiked decoy bombs that reset your combo.",
    genre: "Action",
    controlLabel: "Rapid Tap",
    cover: "/assets/arcade/covers/mole-blitz.webp",
    hasLeaderboard: true,
    modes: [{ id: "default", label: "45s Blitz" }],
    scoreUnit: "pts",
    controlsHint: "Tap critters as soon as they pop up. Never tap spiked bombs.",
  },
  {
    slug: "shard-puzzle",
    title: "Shard Puzzle",
    tagline: "Reassemble scrambled artworks tile by tile.",
    description:
      "Pick an illustration and grid size, then tap two tiles to swap them into place. Hold Peek anytime to preview the reference art.",
    genre: "Mind",
    controlLabel: "Tap to Swap",
    cover: "/assets/arcade/covers/shard-puzzle.webp",
    hasLeaderboard: true,
    modes: [
      { id: "3x3", label: "3×3" },
      { id: "4x4", label: "4×4" },
      { id: "5x5", label: "5×5" },
    ],
    scoreUnit: "pts",
    controlsHint: "Tap one tile, then tap another tile to swap their positions until complete.",
  },
];

export function getArcadeGame(slug: string): ArcadeGameMeta | undefined {
  return ARCADE_GAMES.find((game) => game.slug === slug);
}
