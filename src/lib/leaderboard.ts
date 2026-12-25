import { API_URL, apiRequest } from "./api";
import type { ErrorMode } from "../engine/session";
import type { LayoutId } from "../layouts/types";
import type { WordLang } from "./testWords";

export interface LeaderboardEntry {
  username: string;
  value: number;
}

export interface RankedRun {
  id: string;
  text: string;
  done: boolean;
}

export interface RankedChunk {
  text: string;
  done: boolean;
}

export interface KeyEvent {
  /** Milliseconds since the first keystroke. */
  t: number;
  /** Key hold duration in ms (keyup - keydown). */
  d: number;
  /** Produced character (NFC) or "Backspace". */
  k: string;
  /** Physical KeyboardEvent.code. */
  c: string;
  /** KeyboardEvent.isTrusted. */
  tr: boolean;
}

/** Starts a server-scored one-minute test; the server returns only the initial chunk. */
export function startRankedTest(lang: WordLang, layout: LayoutId): Promise<RankedRun> {
  return apiRequest<RankedRun>("/api/tests", { method: "POST", body: { lang, layout }, auth: true });
}

/** Stamps the server-side start time on the user's first keystroke. */
export function beginRankedTest(id: string): Promise<void> {
  return apiRequest<void>(`/api/tests/${encodeURIComponent(id)}/begin`, { method: "POST", auth: true });
}

/** Requests the next slice of words once the user approaches the end of the revealed buffer. */
export function fetchNextChunk(id: string, typedChars: number): Promise<RankedChunk> {
  return apiRequest<RankedChunk>(`/api/tests/${encodeURIComponent(id)}/chunk`, {
    method: "POST",
    body: { typedChars },
    auth: true,
  });
}

/** Submits the keystroke log for a ranked test and returns the server-verified score and accuracy. */
export function finishRankedTest(
  id: string,
  mode: ErrorMode,
  events: KeyEvent[],
): Promise<{ score: number; accuracy: number }> {
  return apiRequest<{ score: number; accuracy: number }>(`/api/tests/${encodeURIComponent(id)}/finish`, {
    method: "POST",
    body: { mode, events },
    auth: true,
  });
}

export async function fetchWpmLeaderboard(layout: LayoutId, limit = 50): Promise<LeaderboardEntry[]> {
  if (!API_URL) return [];
  try {
    return await apiRequest<LeaderboardEntry[]>(`/api/leaderboard/wpm?layout=${encodeURIComponent(layout)}&limit=${limit}`);
  } catch {
    return [];
  }
}

export async function fetchStreakLeaderboard(limit = 50): Promise<LeaderboardEntry[]> {
  if (!API_URL) return [];
  try {
    return await apiRequest<LeaderboardEntry[]>(`/api/leaderboard/streak?limit=${limit}`);
  } catch {
    return [];
  }
}
