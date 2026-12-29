import type { SkImage } from '@shopify/react-native-skia';
import * as Print from 'expo-print';

import type { ColoringPage } from '@/content/schema/page';
import { isLandscape, linesSvg, pictureImg, printHtml } from '@/engine/drawing/printPage';

export type PrintWhat = 'lines' | 'colour';

/**
 * Opens iOS's print dialog (AirPrint) for a child's own drawing: its lines on white, to colour again on paper, or the
 * picture as coloured (the same image the camera saves). Nothing goes anywhere except to the printer the grown-up picks.
 * Own drawings only: the built-in pictures' licences do not allow printing (docs/ROADMAP.md D17).
 */
export async function printPicture(page: ColoringPage, what: PrintWhat, image: SkImage | null): Promise<void> {
  const body = what === 'lines' || !image ? linesSvg(page) : pictureImg(image.encodeToBase64());
  try {
    await Print.printAsync({
      html: printHtml(body),
      orientation: isLandscape(page) ? Print.Orientation.landscape : Print.Orientation.portrait,
    });
  } catch (e) {
    // Cancel in the print dialog comes back as "Printing did not complete" (expo-print's PrintIncompleteException):
    // the grown-up changed their mind, not a failure, so no message.
    if (e instanceof Error && /did not complete/i.test(e.message)) return;
    throw e;
  }
}
