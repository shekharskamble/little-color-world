import { useLocalSearchParams } from 'expo-router';

import { getNumberItem } from '@/content/numbers';
import { getPage } from '@/content/registry';
import { NumberScreen } from '@/features/numbers/NumberScreen';
import { ComingSoon } from '@/ui/ComingSoon';

export default function NumberRoute() {
  const { itemId } = useLocalSearchParams<{ itemId: string }>();
  const item = getNumberItem(itemId);
  const page = item && getPage(item.pageId);
  // Unknown item or page (e.g. a stale deep link): a harmless dead end, never a crash.
  if (!item || !page) return <ComingSoon glyph="🔍" title="Picture not found" phase={4} />;
  return <NumberScreen key={`${item.id}@${item.version}`} item={item} page={page} />;
}
