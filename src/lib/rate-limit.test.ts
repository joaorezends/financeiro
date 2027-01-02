import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createRateLimiter } from "./rate-limit";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

test("recusa acima do limite e libera na janela seguinte", () => {
  const limiter = createRateLimiter({ limit: 2, windowMs: 60_000 });
  expect([limiter.hit("a"), limiter.hit("a")]).toEqual([0, 0]);
  vi.advanceTimersByTime(20_000);
  expect(limiter.hit("a")).toBe(40);
  vi.advanceTimersByTime(40_000);
  expect(limiter.hit("a")).toBe(0);
});

test("chaves são independentes e podem ser zeradas", () => {
  const limiter = createRateLimiter({ limit: 1, windowMs: 60_000 });
  limiter.hit("a");
  expect(limiter.hit("b")).toBe(0);
  expect(limiter.hit("a")).toBeGreaterThan(0);
  limiter.reset("a");
  expect(limiter.hit("a")).toBe(0);
});

test("respeita o teto de chaves, descartando as mais antigas", () => {
  const limiter = createRateLimiter({ limit: 1, windowMs: 60_000, maxKeys: 2 });
  for (const key of ["a", "b", "c"]) limiter.hit(key);
  expect(limiter.hit("c")).toBeGreaterThan(0);
  expect(limiter.hit("a")).toBe(0);
});
