import { useLocalSearchParams } from 'expo-router';

import { getDotsItem } from '@/content/dots';
import { getNumberItem } from '@/content/numbers';
import { getPage } from '@/content/registry';
import { DotsScreen } from '@/features/dots/DotsScreen';
import { demoCount } from '@/features/games/demo';
import { ComingSoon } from '@/ui/ComingSoon';

export default function DotsRoute() {
  const { dotsId, demo } = useLocalSearchParams<{ dotsId: string; demo?: string }>();
  const item = getDotsItem(dotsId);
  const colours = item && getNumberItem(item.numberItemId);
  const page = item && getPage(item.pageId);
  // Unknown item, colours or page (e.g. a stale deep link): a harmless dead end, never a crash.
  if (!item || !colours || !page) return <ComingSoon glyph="🔍" title="Picture not found" phase={4} />;
  return <DotsScreen key={`${item.id}@${item.version}`} item={item} colours={colours} page={page} demoJoined={demoCount(demo)} />;
}
