// Device cache of RAW stage B output only (PD §8, S.9 #15). Post-C levels are never cached: on every
// load the session re-runs C-1..C-9 with the current lexicon. The key carries everything that changes
// raw B output or its interpretation.

export interface RawBCacheKeyParts {
  readonly menuJson: string;
  readonly userLanguage: string;
  readonly promptId: string;
  readonly schemaVersion: string;
  readonly modelId: string;
  readonly lexiconVersion: string;
}

/** FNV-1a 32-bit, hex. Deterministic and synchronous (browser and Node). Not a security hash. */
export function fnv1a(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

export function rawBCacheKey(p: RawBCacheKeyParts): string {
  return ["rawB", fnv1a(p.menuJson), p.userLanguage, p.promptId, `schema-${p.schemaVersion}`, p.modelId, p.lexiconVersion].join("|");
}
