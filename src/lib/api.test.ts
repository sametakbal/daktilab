import { afterEach, describe, expect, it, vi } from "vitest";

const jsonResponse = (body: unknown, status = 200) =>
  new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: status === 204 ? {} : { "Content-Type": "application/json" },
  });

describe("apiRequest", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("extracts RFC 9457 ProblemDetail detail message on error", async () => {
    vi.stubEnv("VITE_API_URL", "http://localhost:8080");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ status: 409, title: "Conflict", detail: "Username is taken" }, 409)));

    const { apiRequest, ApiError } = await import("./api");
    await expect(apiRequest("/api/me/username", { method: "PUT", body: { username: "taken" } })).rejects.toMatchObject({
      name: ApiError.name,
      status: 409,
      message: "Username is taken",
    });
  });

  it("refreshes tokens once on 401 and retries the original request", async () => {
    vi.stubEnv("VITE_API_URL", "http://localhost:8080");
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ status: 401, detail: "Expired" }, 401))
      .mockResolvedValueOnce(jsonResponse({ accessToken: "new-access", refreshToken: "new-refresh", expiresIn: 3600 }, 200))
      .mockResolvedValueOnce(jsonResponse({ id: "u1", email: "a@b.com", profile: null }, 200));
    vi.stubGlobal("fetch", fetchMock);

    const { apiRequest, getTokens, setTokens } = await import("./api");
    setTokens({ accessToken: "old-access", refreshToken: "old-refresh", expiresIn: 3600 });

    const me = await apiRequest<{ id: string }>("/api/me", { auth: true });
    expect(me.id).toBe("u1");
    expect(getTokens()?.accessToken).toBe("new-access");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("returns undefined on 204 No Content", async () => {
    vi.stubEnv("VITE_API_URL", "http://localhost:8080");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(null, 204)));

    const { apiRequest } = await import("./api");
    expect(await apiRequest("/api/progress", { auth: true })).toBeUndefined();
  });
});
