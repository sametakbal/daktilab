import { createRoot, createSignal } from "solid-js";
import { API_URL, apiRequest, getTokens, oauthUrl, onTokensCleared, setTokens, type Tokens } from "../lib/api";

export interface Profile {
  id: string;
  username: string;
}

export interface AuthUser {
  id: string;
  email: string | null;
}

interface MeResponse {
  id: string;
  email: string | null;
  profile: Profile | null;
}

function createAuthStore() {
  const [user, setUser] = createSignal<AuthUser | null>(null);
  const [profile, setProfile] = createSignal<Profile | null>(null);
  const [ready, setReady] = createSignal(!API_URL || !getTokens());

  onTokensCleared(() => {
    setUser(null);
    setProfile(null);
  });

  async function loadMe(): Promise<void> {
    if (!API_URL || !getTokens()) {
      setUser(null);
      setProfile(null);
      return;
    }
    try {
      const me = await apiRequest<MeResponse>("/api/me", { auth: true });
      setUser({ id: me.id, email: me.email });
      setProfile(me.profile);
    } catch {
      setUser(null);
      setProfile(null);
    }
  }

  if (API_URL && getTokens()) {
    void loadMe().finally(() => setReady(true));
  }

  async function signUpWithPassword(email: string, password: string): Promise<void> {
    const tokens = await apiRequest<Tokens>("/api/auth/signup", { method: "POST", body: { email, password } });
    setTokens(tokens);
    await loadMe();
  }

  async function signInWithPassword(email: string, password: string): Promise<void> {
    const tokens = await apiRequest<Tokens>("/api/auth/signin", { method: "POST", body: { email, password } });
    setTokens(tokens);
    await loadMe();
  }

  async function exchangeOAuthCode(code: string): Promise<void> {
    const tokens = await apiRequest<Tokens>("/api/auth/exchange", { method: "POST", body: { code } });
    setTokens(tokens);
    await loadMe();
  }

  async function fetchProviders(): Promise<string[]> {
    if (!API_URL) return [];
    try {
      const res = await apiRequest<{ providers: string[] }>("/api/auth/providers");
      return Array.isArray(res.providers) ? res.providers : [];
    } catch {
      return [];
    }
  }

  function signInWithOAuth(provider: string): void {
    window.location.assign(oauthUrl(provider));
  }

  async function signOut(): Promise<void> {
    const refreshToken = getTokens()?.refreshToken;
    setTokens(null);
    setUser(null);
    setProfile(null);
    if (API_URL && refreshToken) {
      try {
        await apiRequest<void>("/api/auth/signout", { method: "POST", body: { refreshToken } });
      } catch {
        // local session is already cleared
      }
    }
  }

  /** Claims a username for the signed-in user (first login), or renames it later. */
  async function claimUsername(username: string): Promise<{ ok: boolean; error?: string }> {
    if (!API_URL) return { ok: false, error: "API is not configured" };
    if (!user()) return { ok: false, error: "Not signed in" };
    try {
      const updated = await apiRequest<Profile>("/api/me/username", {
        method: "PUT",
        body: { username },
        auth: true,
      });
      setProfile(updated);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  }

  return {
    user,
    profile,
    ready,
    signUpWithPassword,
    signInWithPassword,
    exchangeOAuthCode,
    fetchProviders,
    signInWithOAuth,
    signOut,
    claimUsername,
  };
}

export const auth = createRoot(createAuthStore);
