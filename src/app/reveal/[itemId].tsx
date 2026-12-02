import { useLocalSearchParams } from 'expo-router';

import { getPage } from '@/content/registry';
import { getRevealItem } from '@/content/reveal';
import { RevealScreen } from '@/features/reveal/RevealScreen';
import { ComingSoon } from '@/ui/ComingSoon';

export default function RevealRoute() {
  const { itemId } = useLocalSearchParams<{ itemId: string }>();
  const item = getRevealItem(itemId);
  const page = item && getPage(item.pageId);
  // Unknown item or page (e.g. a stale deep link): a harmless dead end, never a crash.
  if (!item || !page) return <ComingSoon glyph="🔍" title="Picture not found" phase={4} />;
  return <RevealScreen key={`${item.id}@${item.version}`} item={item} page={page} />;
}
