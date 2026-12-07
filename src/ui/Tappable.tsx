import { Pressable, type GestureResponderEvent, type PressableProps } from 'react-native';

import { tapFeedback } from './feedback';

/**
 * A Pressable that gives the app's button feedback (a light haptic and a soft pop, src/ui/feedback.ts) on every press.
 * Use it for anything a child presses as a button; plain Pressable is only for surfaces that are not buttons.
 * Disabled buttons give no feedback (Pressable does not call onPress).
 */
export function Tappable({ onPress, ...rest }: PressableProps) {
  const press = onPress
    ? (e: GestureResponderEvent) => {
        tapFeedback();
        onPress(e);
      }
    : onPress;
  return <Pressable {...rest} onPress={press} />;
}
