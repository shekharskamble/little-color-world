import type { StyleProp, ViewStyle } from 'react-native';

import { buttonDiameter, useCompact } from './compact';
import { Icon } from './Icon';
import type { IconName } from './icons';
import { ToyButton } from './ToyButton';
import { size, tones, type Tone } from './tokens';

type Props = {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
  diameter?: number;
  /** On a phone in landscape, this exact size instead of the scaled `diameter` (the side rails' RAIL_BUTTON). */
  compactDiameter?: number;
  tone?: Tone;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({ icon, accessibilityLabel, onPress, disabled = false, diameter = 80, compactDiameter, tone = 'white', style }: Props) {
  // Smaller on a phone in landscape (compact.ts); unchanged on iPad.
  const compact = useCompact();
  const d = compact && compactDiameter !== undefined ? compactDiameter : buttonDiameter(diameter, compact, size.touchMin);
  return (
    <ToyButton
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      disabled={disabled}
      tone={tone}
      hitSlop={8}
      style={[{ width: d, height: d + size.lip }, style]}
    >
      {compact ? (
        // Phone: a bolder line (owner 2026-12-25: the icons looked too thin), about 3 points like the iPad's buttons.
        <Icon name={icon} size={d * 0.54} color={tones[tone].icon} strokeWidth={6} />
      ) : (
        <Icon name={icon} size={d * (d >= 88 ? 0.56 : 0.5)} color={tones[tone].icon} strokeWidth={d >= 88 ? 6 : d >= 80 ? 5.5 : d >= 60 ? 4.5 : 3.5} />
      )}
    </ToyButton>
  );
}
