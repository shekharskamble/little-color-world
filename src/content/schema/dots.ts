import { z } from 'zod';

/** A dot's place in page units, rounded to 0.1. */
const Dot = z.tuple([z.number(), z.number()]);

/**
 * Dot to Dot (docs/UX.md "Dot to Dot"): numbered dots around a picture's outer edge, joined in order; closing the
 * shape shows the picture in its Color by Number colours. Written by `npm run lcw -- dots add`, which traces the
 * page's silhouette; `pageVersion` says which version of the artwork the dots were traced from.
 */
export const DotsItem = z.object({
  schemaVersion: z.literal(1),
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{1,63}$/),
  version: z.number().int().positive(),
  /** Sort order in the picture list: fewest dots first. */
  order: z.number().int(),
  /** The Color by Number item whose colours the finished picture shows. */
  numberItemId: z.string().min(1),
  pageId: z.string().min(1),
  pageVersion: z.number().int().positive(),
  /** In joining order, clockwise; the first is where the child starts. */
  dots: z.array(Dot).min(6).max(24),
});

export type DotsItem = z.infer<typeof DotsItem>;
