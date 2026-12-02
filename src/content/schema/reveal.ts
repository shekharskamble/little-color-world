import { z } from 'zod';

import { ColorHex } from './fill';
import { RegionId } from './page';

/**
 * Magic Reveal (docs/UX.md "Magic Reveal"): a coloring page with a colour for every part, hidden under a blank cover
 * until the child rubs it away. Its own pictures, not Color by Number's (owner 2026-11-28), so they stay a surprise.
 */
export const RevealItem = z.object({
  schemaVersion: z.literal(1),
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{1,63}$/),
  version: z.number().int().positive(),
  /** Sort order in the picture list. */
  order: z.number().int(),
  pageId: z.string().min(1),
  /** A plain colour for every part the page leaves to the child, background included. */
  fills: z.record(RegionId, ColorHex),
});

export type RevealItem = z.infer<typeof RevealItem>;
