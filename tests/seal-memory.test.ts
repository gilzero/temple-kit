import { expect, test } from "bun:test";
import { createSealMemory, isSealStorageKey } from "../src/seal-memory";

test("seals merge across tabs and ignore unknown ids", () => {
  const saved = new Map<string, string>([["seals", "1,5,99,abc"]]);
  const memory = createSealMemory({
    read: (key) => saved.get(key) ?? null,
    write: (key, value) => void saved.set(key, value),
    isLandmark: (id) => [1, 4, 5, 8].includes(id),
    landmarkIds: [1, 4, 5, 8],
  });
  expect(memory.savedSeals()).toEqual([1, 5]);
  const local = new Set([1]);
  memory.recordSeal(local, 4);
  expect([...local].sort((a, b) => a - b)).toEqual([1, 4, 5]);
  saved.set("seals", "1,4,5,8");
  memory.syncSeals(local);
  expect([...local].sort((a, b) => a - b)).toEqual([1, 4, 5, 8]);
});

test("concurrent tabs writing different seals do not overwrite each other", () => {
  const shared = new Map<string, string>([["seals", "1"]]);
  const ids = [1, 4, 5, 8];
  const make = (readOverride?: (key: string) => string | null) =>
    createSealMemory({
      read: readOverride ?? ((key) => shared.get(key) ?? null),
      write: (key, value) => void shared.set(key, value),
      isLandmark: (id) => ids.includes(id),
      landmarkIds: ids,
    });

  // Both tabs read before either writes (simulated stale snapshot on read).
  const snapshot = new Map(shared);
  const tabA = make((k) => snapshot.get(k) ?? null);
  const tabB = make((k) => snapshot.get(k) ?? null);
  const sealsA = new Set([1]);
  const sealsB = new Set([1]);
  tabA.recordSeal(sealsA, 4);
  tabB.recordSeal(sealsB, 5);

  // Even though "seals" was overwritten by Tab B ("1,5"), per-seal keys keep both 4 and 5.
  const syncedA = make();
  const syncedB = make();
  syncedA.syncSeals(sealsA);
  syncedB.syncSeals(sealsB);
  expect([...sealsA].sort((a, b) => a - b)).toEqual([1, 4, 5]);
  expect([...sealsB].sort((a, b) => a - b)).toEqual([1, 4, 5]);
});

test("empty seals storage never yields landmark 0 and key matcher covers per-seal keys", () => {
  const saved = new Map<string, string>([["seals", ""]]);
  const memory = createSealMemory({
    read: (key) => saved.get(key) ?? null,
    write: (key, value) => void saved.set(key, value),
    isLandmark: (id) => id === 0 || id === 1,
    landmarkIds: [0, 1],
  });
  expect(memory.savedSeals()).toEqual([]);
  const key = (k: string) => `kaiyuan.${k}`;
  expect(isSealStorageKey(null, key)).toBe(true);
  expect(isSealStorageKey("kaiyuan.seals", key)).toBe(true);
  expect(isSealStorageKey("kaiyuan.seal.4", key)).toBe(true);
  expect(isSealStorageKey("kaiyuan.language", key)).toBe(false);
});
