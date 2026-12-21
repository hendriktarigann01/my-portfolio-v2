import { NextRequest, NextResponse } from "next/server";
import { fetchTopScores, insertArcadeScore } from "@/lib/arcade/supabase";

const GAME_SCORE_CAPS: Record<string, number> = {
  "star-drop": 50000,
  "decibel-rush": 15000,
  "mind-arena": 20000,
  "cipher-flip": 20000,
  "mole-blitz": 30000,
  "shard-puzzle": 20000,
};

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 15;
const ipRequests = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const recent = (ipRequests.get(ip) ?? []).filter((ts) => ts > windowStart);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipRequests.set(ip, recent);
    return true;
  }

  recent.push(now);
  ipRequests.set(ip, recent);

  // Prune stale IPs periodically to prevent unbounded growth in long-lived instances
  if (ipRequests.size > 500) {
    for (const [key, timestamps] of ipRequests.entries()) {
      if (timestamps.every((ts) => ts <= windowStart)) {
        ipRequests.delete(key);
      }
    }
  }

  return false;
}

function sanitizePlayerName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F<>]/g, "").trim();
  if (cleaned.length < 2 || cleaned.length > 20) return null;
  return cleaned;
}

function sanitizeMode(raw: unknown): string {
  if (typeof raw !== "string") return "default";
  const cleaned = raw.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
  return cleaned.length > 0 && cleaned.length <= 32 ? cleaned : "default";
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const game = searchParams.get("game")?.trim() ?? "";
  const mode = sanitizeMode(searchParams.get("mode"));
  const limitParam = Number(searchParams.get("limit") ?? "10");
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 25) : 10;

  if (!Object.hasOwn(GAME_SCORE_CAPS, game)) {
    return NextResponse.json(
      { error: "Invalid game slug", scores: [], online: false },
      { status: 400 }
    );
  }

  const result = await fetchTopScores(game, mode, limit);
  return NextResponse.json({
    scores: result.scores,
    online: result.available,
  });
}

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many score submissions. Please wait a minute." },
      { status: 429 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const gameSlug = typeof body.game_slug === "string" ? body.game_slug.trim() : "";
  if (!Object.hasOwn(GAME_SCORE_CAPS, gameSlug)) {
    return NextResponse.json({ error: "Unsupported game slug" }, { status: 400 });
  }

  const playerName = sanitizePlayerName(body.player_name);
  if (!playerName) {
    return NextResponse.json(
      { error: "Player name must be between 2 and 20 characters" },
      { status: 400 }
    );
  }

  const rawScore = Number(body.score);
  const maxScore = GAME_SCORE_CAPS[gameSlug];
  if (!Number.isInteger(rawScore) || rawScore < 0 || rawScore > maxScore) {
    return NextResponse.json({ error: "Score out of valid range" }, { status: 400 });
  }

  let durationMs: number | null = null;
  if (body.duration_ms !== undefined && body.duration_ms !== null) {
    const parsedDuration = Number(body.duration_ms);
    if (!Number.isInteger(parsedDuration) || parsedDuration < 0 || parsedDuration > 3_600_000) {
      return NextResponse.json({ error: "Invalid duration" }, { status: 400 });
    }
    durationMs = parsedDuration;
  }

  let safeMeta: Record<string, unknown> = {};
  if (body.meta && typeof body.meta === "object" && !Array.isArray(body.meta)) {
    const serialized = JSON.stringify(body.meta);
    if (serialized.length <= 512) {
      safeMeta = body.meta as Record<string, unknown>;
    }
  }

  const mode = sanitizeMode(body.mode);

  const result = await insertArcadeScore({
    game_slug: gameSlug,
    mode,
    player_name: playerName,
    score: rawScore,
    duration_ms: durationMs,
    meta: safeMeta,
  });

  return NextResponse.json({
    saved: result.saved,
    offline: result.offline,
    record: result.record ?? null,
  });
}
