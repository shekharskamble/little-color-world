import * as Print from 'expo-print';

import type { ColoringPage } from '@/content/schema/page';

import { isLandscape, printHtml } from './pageSvg';

/**
 * Opens iOS's print dialog (AirPrint) with the blank page. My Pages only (docs/ROADMAP.md D17): the built-in pictures'
 * licences do not allow printing. Nothing is sent anywhere except to the printer the grown-up picks.
 */
export async function printOwnPage(page: ColoringPage): Promise<void> {
  await Print.printAsync({
    html: printHtml(page),
    orientation: isLandscape(page) ? Print.Orientation.landscape : Print.Orientation.portrait,
  });
}
