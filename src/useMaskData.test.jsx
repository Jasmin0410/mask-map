import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { useMaskData } from "./useMaskData";

const features = [{ properties: { id: "a" } }];
const success = { ok: true, json: async () => ({ features }) };
const advance = (ms) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", vi.fn());
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test("loads the data only once", async () => {
  fetch.mockResolvedValue(success);
  const { result } = renderHook(() => useMaskData());
  await advance(0);
  expect(result.current).toEqual({ stores: features, failed: false });
  await advance(3600000);
  expect(fetch).toHaveBeenCalledTimes(1);
});

test("retries after network, HTTP and format errors", async () => {
  fetch
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce({ ok: false, status: 500 })
    .mockResolvedValueOnce({ ok: true, json: async () => ({}) })
    .mockResolvedValue(success);
  const { result } = renderHook(() => useMaskData());
  await advance(0);
  expect(result.current).toEqual({ stores: [], failed: true });
  await advance(120000);
  expect(result.current.failed).toBe(true);
  await advance(60000);
  expect(result.current).toEqual({ stores: features, failed: false });
});
