import { MOTION_MS, PICTURE_MOTIONS, REST, motionFor, motionPose } from './pictureMotion';

describe('pictureMotion', () => {
  it('plays the dance for a missing or unknown move', () => {
    expect(motionFor(undefined)).toBe('dance');
    expect(motionFor('moonwalk')).toBe('dance');
    expect(motionFor('swim')).toBe('swim');
  });

  it.each(PICTURE_MOTIONS)('%s starts and ends at rest', (m) => {
    for (const t of [0, 1, -0.5, 1.5]) {
      const p = motionPose(m, t);
      expect(p.x).toBeCloseTo(REST.x, 6);
      expect(p.y).toBeCloseTo(REST.y, 6);
      expect(p.rotate).toBeCloseTo(REST.rotate, 6);
      expect(p.scaleX).toBeCloseTo(1, 6);
      expect(p.scaleY).toBeCloseTo(1, 6);
    }
  });

  it.each(PICTURE_MOTIONS)('%s really moves, stays gentle and never jumps', (m) => {
    let moved = 0;
    let prev = motionPose(m, 0);
    const steps = 600;
    for (let i = 1; i <= steps; i++) {
      const p = motionPose(m, i / steps);
      moved = Math.max(moved, Math.abs(p.x), Math.abs(p.y), Math.abs(p.rotate));
      // Gentle: never turned more than about 6 degrees, squashed or stretched more than 10%, or moved past 40%.
      expect(Math.abs(p.rotate)).toBeLessThan(0.11);
      expect(Math.abs(p.scaleX - 1)).toBeLessThan(0.1);
      expect(Math.abs(p.scaleY - 1)).toBeLessThan(0.1);
      expect(Math.abs(p.x)).toBeLessThan(0.4);
      expect(Math.abs(p.y)).toBeLessThan(0.4);
      // Smooth: a 60 fps frame of a two-second move is about 1/120 of t; no step jumps more than a few per cent.
      expect(Math.abs(p.x - prev.x)).toBeLessThan(0.02);
      expect(Math.abs(p.y - prev.y)).toBeLessThan(0.02);
      prev = p;
    }
    expect(moved).toBeGreaterThan(0.03);
  });

  it('keeps every move short', () => {
    for (const m of PICTURE_MOTIONS) expect(MOTION_MS[m]).toBeLessThanOrEqual(2000);
  });
});
