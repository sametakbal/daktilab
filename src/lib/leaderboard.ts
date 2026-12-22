import { API_URL, apiRequest } from "./api";
import type { LayoutId } from "../layouts/types";
import type { WordLang } from "./testWords";

export interface LeaderboardEntry {
  username: string;
  value: number;
}

export interface RankedRun {
  id: string;
  text: string;
}

/** Starts a server-scored one-minute test; the server chooses the passage and stamps the start time. */
export function startRankedTest(lang: WordLang, layout: LayoutId): Promise<RankedRun> {
  return apiRequest<RankedRun>("/api/tests", { method: "POST", body: { lang, layout }, auth: true });
}

/** Submits the typed text for a ranked test and returns the server-computed score (correct words). */
export async function finishRankedTest(id: string, typed: string, accuracy: number): Promise<number> {
  const res = await apiRequest<{ score: number }>(`/api/tests/${encodeURIComponent(id)}/finish`, {
    method: "POST",
    body: { typed, accuracy },
    auth: true,
  });
  return res.score;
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
