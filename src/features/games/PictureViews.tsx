import { useMemo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { FillStyle } from '@/content/schema/fill';
import { PageThumbnail } from '@/render/PageThumbnail';

import type { ColouredPicture } from './pictures';

/** A shadow's colour: soft ink, so the shape reads as a shadow and not as a black hole. */
const SHADOW = '#4A4458';

/** The picture in colour, fitted to its box. `full` keeps the background colour (memory cards, puzzle pieces). */
export function PictureView({ picture, full = false, style }: { picture: ColouredPicture; full?: boolean; style?: StyleProp<ViewStyle> }) {
  return <PageThumbnail page={picture.page} fills={full ? picture.fills : picture.parts} fit="content" style={style} />;
}

/** The picture's shadow: every part one dark colour, so only its outline shape is left to recognise. */
export function ShadowView({ picture, style }: { picture: ColouredPicture; style?: StyleProp<ViewStyle> }) {
  const fills = useMemo(() => {
    const shadow: FillStyle = { type: 'solid', color: SHADOW };
    return Object.fromEntries(picture.page.regions.filter((r) => r.id !== 'background').map((r) => [r.id, shadow]));
  }, [picture]);
  return <PageThumbnail page={picture.page} fills={fills} fit="content" style={style} />;
}
