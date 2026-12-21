export type ArcadeAvatarId = "fox" | "knight" | "visor" | "cat" | "bot" | "ronin";

export const ARCADE_AVATARS: { id: ArcadeAvatarId; label: string }[] = [
  { id: "visor", label: "Visor" },
  { id: "fox", label: "Fox" },
  { id: "knight", label: "Knight" },
  { id: "cat", label: "Cat" },
  { id: "bot", label: "Bot" },
  { id: "ronin", label: "Ronin" },
];

export interface LocalPersonalBest {
  score: number;
  durationMs?: number;
  updatedAt: string;
}

export interface SpinHistoryItem {
  value: string;
  at: string;
}

const BESTS_KEY = "arcade_personal_bests_v1";
const LAST_PLAYED_KEY = "arcade_last_played_v1";
const PLAYER_NAME_KEY = "arcade_player_name_v1";
const PLAYER_AVATAR_KEY = "arcade_player_avatar_v1";
const SPIN_ENTRIES_KEY = "arcade_spin_entries_v1";
const SPIN_HISTORY_KEY = "arcade_spin_history_v1";

const DEFAULT_SPIN_ENTRIES = [
  "Nasi Goreng",
  "Bakmi Jawa",
  "Ayam Bakar",
  "Ramen",
  "Sate Taichan",
  "Gado-Gado",
];

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function getAllPersonalBests(): Record<string, LocalPersonalBest> {
  return safeReadJson<Record<string, LocalPersonalBest>>(BESTS_KEY, {});
}

export function getPersonalBest(slug: string, mode = "default"): LocalPersonalBest | null {
  const all = getAllPersonalBests();
  return all[`${slug}:${mode}`] ?? null;
}

export function getBestAcrossModes(slug: string): number {
  const all = getAllPersonalBests();
  let best = 0;
  for (const [key, value] of Object.entries(all)) {
    if (key.startsWith(`${slug}:`) && value.score > best) {
      best = value.score;
    }
  }
  return best;
}

export function savePersonalBest(
  slug: string,
  mode: string,
  score: number,
  durationMs?: number
): boolean {
  const all = getAllPersonalBests();
  const key = `${slug}:${mode}`;
  const current = all[key];

  const isBetter =
    !current ||
    score > current.score ||
    (score === current.score &&
      durationMs !== undefined &&
      current.durationMs !== undefined &&
      durationMs < current.durationMs);

  if (!isBetter) return false;

  all[key] = {
    score,
    durationMs,
    updatedAt: new Date().toISOString(),
  };
  safeWriteJson(BESTS_KEY, all);
  return true;
}

export function getLastPlayed(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(LAST_PLAYED_KEY);
  } catch {
    return null;
  }
}

export function setLastPlayed(slug: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LAST_PLAYED_KEY, slug);
  } catch {
    // Ignore
  }
}

export function getPlayerName(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(PLAYER_NAME_KEY) ?? "";
  } catch {
    return "";
  }
}

export function setPlayerName(name: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PLAYER_NAME_KEY, name.trim().slice(0, 20));
  } catch {
    // Ignore
  }
}

export function getPlayerAvatar(): ArcadeAvatarId {
  if (typeof window === "undefined") return "visor";
  try {
    const val = window.localStorage.getItem(PLAYER_AVATAR_KEY) as ArcadeAvatarId | null;
    if (val && ARCADE_AVATARS.some((a) => a.id === val)) return val;
    return "visor";
  } catch {
    return "visor";
  }
}

export function setPlayerAvatar(id: ArcadeAvatarId): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PLAYER_AVATAR_KEY, id);
  } catch {
    // Ignore
  }
}

export function getSpinEntries(): string[] {
  const saved = safeReadJson<string[]>(SPIN_ENTRIES_KEY, []);
  return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_SPIN_ENTRIES;
}

export function setSpinEntries(entries: string[]): void {
  safeWriteJson(SPIN_ENTRIES_KEY, entries);
}

export function getSpinHistory(): SpinHistoryItem[] {
  const saved = safeReadJson<SpinHistoryItem[]>(SPIN_HISTORY_KEY, []);
  return Array.isArray(saved) ? saved : [];
}

export function setSpinHistory(items: SpinHistoryItem[]): void {
  safeWriteJson(SPIN_HISTORY_KEY, items.slice(0, 20));
}
