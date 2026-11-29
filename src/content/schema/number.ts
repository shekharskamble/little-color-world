import { z } from 'zod';

import { ColorHex } from './fill';
import { RegionId } from './page';

/**
 * Color by Number (docs/UX.md "Color by Number"): an existing coloring page with a number on each part and a small
 * plain-colour palette. Number n is `palette[n - 1]`. Tiny parts (eyes, dots, smiles) are `preset`: already coloured,
 * no number. Every colourable part of the page is either numbered or preset (validateNumberItem).
 */
export const NumberItem = z.object({
  schemaVersion: z.literal(1),
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{1,63}$/),
  version: z.number().int().positive(),
  /** Sort order in the picture list. */
  order: z.number().int(),
  pageId: z.string().min(1),
  palette: z.array(ColorHex).min(2).max(6),
  parts: z.record(RegionId, z.number().int().min(1).max(6)),
  preset: z.record(RegionId, ColorHex).default({}),
  /**
   * Where each numbered part's number goes, [x, y, room] in page units, worked out once by `npm run lcw -- number add`
   * (searching the shapes on every open was seconds on an iPad). numbers.test.ts checks they still match the page.
   */
  labels: z.record(RegionId, z.tuple([z.number(), z.number(), z.number()])),
});

export type NumberItem = z.infer<typeof NumberItem>;
