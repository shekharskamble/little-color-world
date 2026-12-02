import { useLocalSearchParams } from 'expo-router';

import { demoCount } from '@/features/games/demo';
import { PairsScreen } from '@/features/pairs/PairsScreen';

export default function PairsRoute() {
  const { demo } = useLocalSearchParams<{ demo?: string }>();
  return <PairsScreen demoFound={demoCount(demo)} />;
}
