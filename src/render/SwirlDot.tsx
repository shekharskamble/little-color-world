import { Canvas, Circle, SweepGradient, vec } from '@shopify/react-native-skia';

/**
 * The "make my own colour" ball: a rainbow swirl, unlike the straight stripes of the Rainbows paint. With `center`, a
 * made colour sits in the middle on a white ring, so the child sees the colour they made. Purely visual: the surrounding
 * button is the touch target.
 */
export function SwirlDot({ size, colors, center }: { size: number; colors: readonly string[]; center?: string }) {
  const r = size / 2;
  return (
    <Canvas style={{ width: size, height: size }} pointerEvents="none">
      <Circle cx={r} cy={r} r={r}>
        <SweepGradient c={vec(r, r)} colors={[...colors]} />
      </Circle>
      {center && <Circle cx={r} cy={r} r={r * 0.46} color="#FFFFFF" />}
      {center && <Circle cx={r} cy={r} r={r * 0.38} color={center} />}
    </Canvas>
  );
}
