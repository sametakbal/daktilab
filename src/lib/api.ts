const rawUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim();

/** Base URL of `daktilab-api`, or `null` when running offline. */
export const API_URL: string | null = rawUrl ? rawUrl.replace(/\/+$/, "") : null;

export interface Tokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const TOKEN_KEY = "daktilab:tokens";
let cachedTokens: Tokens | null | undefined;
let refreshInFlight: Promise<Tokens | null> | null = null;
const clearListeners = new Set<() => void>();

export function onTokensCleared(fn: () => void): () => void {
  clearListeners.add(fn);
  return () => clearListeners.delete(fn);
}

export function getTokens(): Tokens | null {
  if (cachedTokens !== undefined) return cachedTokens;
  if (typeof localStorage === "undefined") return (cachedTokens = null);
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    if (!raw) return (cachedTokens = null);
    const parsed = JSON.parse(raw) as Partial<Tokens>;
    if (typeof parsed.accessToken === "string" && typeof parsed.refreshToken === "string") {
      return (cachedTokens = {
        accessToken: parsed.accessToken,
        refreshToken: parsed.refreshToken,
        expiresIn: typeof parsed.expiresIn === "number" ? parsed.expiresIn : 3600,
      });
    }
  } catch {
    // ignore corrupted storage
  }
  return (cachedTokens = null);
}

export function setTokens(tokens: Tokens | null): void {
  const hadTokens = getTokens() !== null;
  cachedTokens = tokens;
  if (typeof localStorage !== "undefined") {
    try {
      if (tokens) localStorage.setItem(TOKEN_KEY, JSON.stringify(tokens));
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      // ignore storage errors
    }
  }
  if (!tokens && hadTokens) {
    for (const fn of clearListeners) fn();
  }
}

export function oauthUrl(provider: string): string {
  if (!API_URL) throw new ApiError(0, "API is not configured");
  return `${API_URL}/oauth2/authorization/${encodeURIComponent(provider)}`;
}

async function readErrorMessage(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { detail?: unknown; title?: unknown };
    if (typeof data.detail === "string" && data.detail.trim()) return data.detail;
    if (typeof data.title === "string" && data.title.trim()) return data.title;
  } catch {
    // non-JSON error body
  }
  return res.statusText || `HTTP ${res.status}`;
}

async function refreshTokens(): Promise<Tokens | null> {
  if (refreshInFlight) return refreshInFlight;
  const current = getTokens();
  if (!API_URL || !current?.refreshToken) return null;

  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${API_URL}/api/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: current.refreshToken }),
      });
      if (!res.ok) {
        setTokens(null);
        return null;
      }
      const next = (await res.json()) as Tokens;
      setTokens(next);
      return next;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  /** Attach bearer token and auto-refresh once on 401. */
  auth?: boolean;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  if (!API_URL) throw new ApiError(0, "API is not configured");
  const method = options.method ?? (options.body !== undefined ? "POST" : "GET");
  const serialized = options.body !== undefined ? JSON.stringify(options.body) : undefined;

  const send = (accessToken?: string) => {
    const headers: Record<string, string> = {};
    if (serialized !== undefined) headers["Content-Type"] = "application/json";
    if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;
    return fetch(`${API_URL}${path}`, { method, headers, body: serialized });
  };

  let res = await send(options.auth ? getTokens()?.accessToken : undefined);

  if (res.status === 401 && options.auth && getTokens()?.refreshToken) {
    const refreshed = await refreshTokens();
    if (refreshed) res = await send(refreshed.accessToken);
  }

  if (!res.ok) {
    throw new ApiError(res.status, await readErrorMessage(res));
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
