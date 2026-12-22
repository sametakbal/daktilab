import { describe, expect, it, vi } from "vitest";
import { fetchTestWords } from "./testWords";

const fetchReturning = (body: unknown, ok = true) =>
  vi.fn().mockResolvedValue({ ok, json: () => Promise.resolve(body) }) as unknown as typeof fetch;

describe("fetchTestWords", () => {
  it("returns null without an API URL", async () => {
    expect(await fetchTestWords("tr", 10, null)).toBeNull();
  });

  it("calls /api/words/random and returns its words", async () => {
    const fetcher = fetchReturning(["ev", "su"]);
    expect(await fetchTestWords("tr", 10, "http://localhost:8080", fetcher)).toEqual(["ev", "su"]);
    expect(fetcher).toHaveBeenCalledWith("http://localhost:8080/api/words/random?lang=tr&count=10");
  });

  it("returns null on HTTP errors, empty arrays, or network failures", async () => {
    expect(await fetchTestWords("en", 10, "http://localhost:8080", fetchReturning({ detail: "err" }, false))).toBeNull();
    expect(await fetchTestWords("en", 10, "http://localhost:8080", fetchReturning([]))).toBeNull();
    const throwing = vi.fn().mockRejectedValue(new Error("offline")) as unknown as typeof fetch;
    expect(await fetchTestWords("en", 10, "http://localhost:8080", throwing)).toBeNull();
  });
});
