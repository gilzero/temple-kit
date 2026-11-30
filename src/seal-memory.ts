// @file: seal-memory.ts
// @desc: keep seals across open tabs
export interface SealMemoryOptions {
  read(key: string): string | null;
  write(key: string, value: string): void;
  /** Whether a saved id still names a landmark in this temple. */
  isLandmark(id: number): boolean;
  /** Known landmark ids for monotonic per-seal storage keys. */
  landmarkIds?: readonly number[];
}

const sealKeyPrefix = "seal.";
const sealKey = (id: number) => `${sealKeyPrefix}${id}`;

/** Whether a browser StorageEvent key belongs to saved seals. */
export function isSealStorageKey(
  eventKey: string | null,
  storageKey: (key: string) => string,
) {
  return (
    eventKey === null ||
    eventKey === storageKey("seals") ||
    eventKey.startsWith(storageKey(sealKeyPrefix))
  );
}

export function createSealMemory({
  read,
  write,
  isLandmark,
  landmarkIds,
}: SealMemoryOptions) {
  const knownIds = landmarkIds
    ? [...new Set(landmarkIds.filter((id) => isLandmark(id)))]
    : [];

  function savedSeals() {
    const found = new Set<number>();
    const raw = read("seals") ?? "";
    for (const part of raw.split(",")) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const id = Number(trimmed);
      if (Number.isInteger(id) && isLandmark(id)) found.add(id);
    }
    for (const id of knownIds) {
      if (read(sealKey(id)) === "1") found.add(id);
    }
    return [...found];
  }

  /** Add a seal while keeping any collected in another tab. */
  function recordSeal(seals: Set<number>, id: number) {
    for (const saved of savedSeals()) seals.add(saved);
    if (isLandmark(id)) seals.add(id);
    // Monotonic per-seal keys avoid cross-tab read-modify-write overwrites.
    for (const entry of seals) {
      if (!isLandmark(entry)) continue;
      const key = sealKey(entry);
      if (read(key) !== "1") write(key, "1");
    }
    write("seals", [...seals].join(","));
  }

  /** Match the saved seals after another tab changes them. */
  function syncSeals(seals: Set<number>) {
    seals.clear();
    for (const saved of savedSeals()) seals.add(saved);
  }

  return { savedSeals, recordSeal, syncSeals };
}
