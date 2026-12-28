import { AlphaType, ColorType, Skia } from '@shopify/react-native-skia';

import type { RgbaImage } from '@/engine/photoPage/bitmap';
import { DEFAULT_OPTIONS } from '@/engine/photoPage/convert';

/**
 * Decodes a photo the grown-up picked or took and draws it into a bitmap no larger than the converter's working size
 * (a 12-megapixel photo becomes about 1200 × 900). Nothing leaves the device.
 *
 * Orientation: Skia applies a JPEG's EXIF orientation when decoding (checked 2026-12-28 with CanvasKit, the same
 * decoder: a sideways-tagged 400 × 200 JPEG decodes as 200 × 400), and the camera path of expo-image-picker returns
 * upright pixels already, so no turning is done here. Skia cannot decode HEIC, so the picker asks for JPEG
 * (MyPagesScreen: preferredAssetRepresentationMode "compatible", quality below 1).
 */
export async function readPhoto(uri: string): Promise<RgbaImage> {
  const data = await Skia.Data.fromURI(uri);
  const image = Skia.Image.MakeImageFromEncoded(data);
  if (!image) throw new Error('Could not decode the photo');
  const srcW = image.width();
  const srcH = image.height();
  const scale = Math.min(1, DEFAULT_OPTIONS.workSize / Math.max(srcW, srcH));
  const width = Math.max(1, Math.round(srcW * scale));
  const height = Math.max(1, Math.round(srcH * scale));

  const surface = Skia.Surface.MakeOffscreen(width, height);
  if (!surface) throw new Error('Could not make a drawing surface');
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color('#FFFFFF'));
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  canvas.drawImageRect(image, Skia.XYWHRect(0, 0, srcW, srcH), Skia.XYWHRect(0, 0, width, height), paint);
  surface.flush();
  const pixels = surface
    .makeImageSnapshot()
    .readPixels(0, 0, { width, height, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul });
  if (!pixels || pixels instanceof Float32Array) throw new Error('Could not read the photo');
  return { width, height, data: pixels };
}
