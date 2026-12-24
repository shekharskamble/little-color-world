import { View } from 'react-native';

import { buttonDiameter, useCompact } from './compact';
import { size } from './tokens';

/** As wide as the back button (80 pt, smaller on a phone: compact.ts), on the other side, so the title stays centred. */
export function HeaderSpacer() {
  return <View style={{ width: buttonDiameter(80, useCompact(), size.touchMin) }} />;
}
