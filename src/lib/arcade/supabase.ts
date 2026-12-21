export interface ArcadeScoreRecord {
  id: string;
  game_slug: string;
  mode: string;
  player_name: string;
  score: number;
  duration_ms: number | null;
  meta: Record<string, unknown>;
  created_at: string;
}

export interface InsertArcadeScorePayload {
  game_slug: string;
  mode: string;
  player_name: string;
  score: number;
  duration_ms?: number | null;
  meta?: Record<string, unknown>;
}

const SUPABASE_TIMEOUT_MS = 5000;

function getSupabaseConfig(): { url: string; secretKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
  const secretKey =
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !secretKey) return null;
  return { url, secretKey };
}

function buildSupabaseHeaders(secretKey: string): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: secretKey,
  };
  // New sb_secret_* keys are opaque tokens, not JWTs; sending them in Authorization triggers PGRST301.
  if (!secretKey.startsWith("sb_secret_")) {
    headers.Authorization = `Bearer ${secretKey}`;
  }
  return headers;
}

export async function fetchTopScores(
  gameSlug: string,
  mode = "default",
  limit = 10
): Promise<{ available: boolean; scores: ArcadeScoreRecord[] }> {
  const config = getSupabaseConfig();
  if (!config) {
    return { available: false, scores: [] };
  }

  const safeLimit = Math.min(Math.max(limit, 1), 25);
  const query = new URLSearchParams({
    select: "id,game_slug,mode,player_name,score,duration_ms,meta,created_at",
    game_slug: `eq.${gameSlug}`,
    mode: `eq.${mode}`,
    order: "score.desc,duration_ms.asc.nullslast,created_at.asc",
    limit: String(safeLimit),
  });

  try {
    const res = await fetch(`${config.url}/rest/v1/arcade_scores?${query.toString()}`, {
      method: "GET",
      headers: {
        ...buildSupabaseHeaders(config.secretKey),
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(SUPABASE_TIMEOUT_MS),
    });

    if (!res.ok) {
      return { available: false, scores: [] };
    }

    const data = (await res.json()) as ArcadeScoreRecord[];
    return { available: true, scores: Array.isArray(data) ? data : [] };
  } catch {
    return { available: false, scores: [] };
  }
}

export async function insertArcadeScore(
  payload: InsertArcadeScorePayload
): Promise<{ saved: boolean; offline: boolean; record?: ArcadeScoreRecord }> {
  const config = getSupabaseConfig();
  if (!config) {
    return { saved: false, offline: true };
  }

  try {
    const res = await fetch(`${config.url}/rest/v1/arcade_scores`, {
      method: "POST",
      headers: {
        ...buildSupabaseHeaders(config.secretKey),
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({
        game_slug: payload.game_slug,
        mode: payload.mode,
        player_name: payload.player_name,
        score: payload.score,
        duration_ms: payload.duration_ms ?? null,
        meta: payload.meta ?? {},
      }),
      signal: AbortSignal.timeout(SUPABASE_TIMEOUT_MS),
    });

    if (!res.ok) {
      return { saved: false, offline: true };
    }

    const rows = (await res.json()) as ArcadeScoreRecord[];
    return {
      saved: true,
      offline: false,
      record: Array.isArray(rows) ? rows[0] : undefined,
    };
  } catch {
    return { saved: false, offline: true };
  }
}
