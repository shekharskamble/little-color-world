import { z } from 'zod';

import { DotsItem } from './dots';
import { NumberItem } from './number';
import { Theme } from './page';
import { RevealItem } from './reveal';
import { TraceItem } from './trace';

/**
 * Remote content packs (docs/CONTENT_DELIVERY.md). The manifest lists every published pack; each pack's `pack.json`
 * lists its page files. Every file is pinned by size and SHA-256, and the manifest itself is signed (Ed25519), so a
 * file the app accepts is exactly the one the owner published.
 */

const Sha256 = z.string().regex(/^[0-9a-f]{64}$/, 'sha256 must be 64 lowercase hex characters');
/** A path below the content root: lowercase segments only, no "..", no leading slash, no query. */
const ContentPath = z.string().regex(/^[a-z0-9][a-z0-9-]*(\/[a-z0-9][a-z0-9.-]*)*$/, 'Unsafe content path');
const SemVer = z.string().regex(/^\d+\.\d+\.\d+$/);
export const PackId = z.string().regex(/^[a-z][a-z0-9-]{1,47}$/);

export const ManifestPack = z.object({
  id: PackId,
  version: z.number().int().positive(),
  /** Apps older than this skip the pack (e.g. it needs a fill type they cannot draw). */
  minAppVersion: SemVer,
  path: ContentPath,
  sha256: Sha256,
  bytes: z.number().int().positive(),
});

/** A seasonal backdrop file (src/content/schema/season.ts). */
export const ManifestSeason = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]{1,47}$/),
  version: z.number().int().positive(),
  minAppVersion: SemVer,
  path: ContentPath,
  sha256: Sha256,
  bytes: z.number().int().positive(),
});

export const Manifest = z.object({
  schemaVersion: z.literal(1),
  generatedAt: z.string().min(1),
  packs: z.array(ManifestPack).max(500),
  /**
   * Added 2026-12-08. Builds from before then ignore it (zod drops unknown keys). A season missing here is removed from the
   * device, so leaving one out switches it off; built-in seasons stay.
   */
  seasons: z.array(ManifestSeason).max(50).default([]),
});

export const PackFile = z.object({
  /** Page id; the file must hold the page with this id. */
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{1,63}$/),
  path: ContentPath,
  sha256: Sha256,
  bytes: z.number().int().positive(),
});

/** The activities besides Color that a pack can add pictures to (owner 2026-12-08). */
export const PACK_MODES = ['numbers', 'dots', 'reveal', 'puzzle', 'trace'] as const;
export type PackMode = (typeof PACK_MODES)[number];

/**
 * Entries for the other activities, each pointing at a page in this pack or one the app already has. Small (number
 * spots, dots, colours, strokes), so they live in pack.json itself, pinned by its checksum.
 */
export const PackModes = z.object({
  numbers: z.array(NumberItem).max(200).default([]),
  dots: z.array(DotsItem).max(200).default([]),
  reveal: z.array(RevealItem).max(200).default([]),
  puzzle: z.array(RevealItem).max(200).default([]),
  trace: z.array(TraceItem).max(200).default([]),
});

export const PackIndex = z
  .object({
    schemaVersion: z.literal(1),
    id: PackId,
    version: z.number().int().positive(),
    /** A brand-new theme this pack brings; absent when the pack only adds pages to existing themes. */
    theme: Theme.optional(),
    /** May be empty when the pack only brings activity entries for pages the app already has. */
    pages: z.array(PackFile).max(200),
    /** Added 2026-12-08; builds from before then ignore it and install the pages only. */
    modes: PackModes.optional(),
  })
  .refine((p) => p.pages.length > 0 || (p.modes !== undefined && PACK_MODES.some((m) => p.modes![m].length > 0)), 'A pack needs pages or activity entries');

export type ManifestPack = z.infer<typeof ManifestPack>;
export type Manifest = z.infer<typeof Manifest>;
export type ManifestSeason = z.infer<typeof ManifestSeason>;
export type PackFile = z.infer<typeof PackFile>;
export type PackIndex = z.infer<typeof PackIndex>;
export type PackModes = z.infer<typeof PackModes>;
