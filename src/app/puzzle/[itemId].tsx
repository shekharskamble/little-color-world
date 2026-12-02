import { useLocalSearchParams } from 'expo-router';

import { getPuzzleItem } from '@/content/puzzle';
import { demoCount } from '@/features/games/demo';
import { puzzlePicture } from '@/features/games/pictures';
import { PuzzleScreen } from '@/features/puzzle/PuzzleScreen';
import { ComingSoon } from '@/ui/ComingSoon';

export default function PuzzleRoute() {
  const { itemId, demo } = useLocalSearchParams<{ itemId: string; demo?: string }>();
  const item = getPuzzleItem(itemId);
  const picture = item && puzzlePicture(item.id);
  // Unknown item or page (e.g. a stale deep link): a harmless dead end, never a crash.
  if (!item || !picture) return <ComingSoon glyph="🔍" title="Picture not found" phase={4} />;
  return <PuzzleScreen key={`${item.id}@${item.version}`} item={item} picture={picture} demoPlaced={demoCount(demo)} />;
}
