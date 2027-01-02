/**
 * The little move a finished picture makes: the happy dance, or its theme's own move (a fish swims, a rocket blasts
 * off). One short move per finish, at rest at its start and end. Themes name their move as data (Theme.motion), from
 * this fixed list; a name this app does not know plays the dance, so a newer content pack never breaks an older app.
 *
 * Poses are in picture units (x, y as shares of the picture's width and height; rotate in radians). The functions are
 * marked 'worklet' so the UI thread runs them every frame (a plain string: this file stays pure TS).
 */

export const PICTURE_MOTIONS = ['dance', 'swim', 'fly', 'blastoff', 'drive', 'stomp', 'sway', 'buzz'] as const;
export type PictureMotion = (typeof PICTURE_MOTIONS)[number];

/** How long each move lasts, in milliseconds: short, so a two-year-old is never kept waiting. */
export const MOTION_MS: Record<PictureMotion, number> = {
  dance: 1600,
  swim: 2000,
  fly: 1800,
  blastoff: 2000,
  drive: 1900,
  stomp: 1600,
  sway: 1800,
  buzz: 1700,
};

/** Where the picture turns and stretches from: swaying flowers and stomping feet stay on the ground. */
export const MOTION_ORIGIN: Record<PictureMotion, 'center' | 'bottom'> = {
  dance: 'bottom',
  swim: 'center',
  fly: 'center',
  blastoff: 'bottom',
  drive: 'bottom',
  stomp: 'bottom',
  sway: 'bottom',
  buzz: 'center',
};

export interface Pose {
  x: number;
  y: number;
  rotate: number;
  scaleX: number;
  scaleY: number;
}

export const REST: Pose = { x: 0, y: 0, rotate: 0, scaleX: 1, scaleY: 1 };

/** The move for a theme's `motion` value: a known name, or the dance. */
export function motionFor(name: string | undefined): PictureMotion {
  return (PICTURE_MOTIONS as readonly string[]).includes(name ?? '') ? (name as PictureMotion) : 'dance';
}

const TAU = Math.PI * 2;

function clamp01(t: number): number {
  'worklet';
  return Math.min(1, Math.max(0, t));
}

/** Smooth 0 → 1 over [a, b]. */
function ease(t: number, a: number, b: number): number {
  'worklet';
  const u = clamp01((t - a) / (b - a));
  return u * u * (3 - 2 * u);
}

/** 0 at the very start and end, 1 in between: every move eases in from rest and back to it. */
function envelope(t: number, edge = 0.1): number {
  'worklet';
  return ease(t, 0, edge) * (1 - ease(t, 1 - edge, 1));
}

/** The picture's pose at `t` (0 to 1) through `motion`; REST at 0 and 1. */
export function motionPose(motion: PictureMotion, t: number): Pose {
  'worklet';
  const q = clamp01(t);
  const e = envelope(q);
  switch (motion) {
    case 'swim': {
      // Across and back, rising and dipping with a wiggle, like a fish's tail.
      return {
        x: 0.2 * Math.sin(TAU * q) * e,
        y: 0.04 * Math.sin(TAU * 3 * q) * e,
        rotate: 0.09 * Math.sin(TAU * 3 * q) * e,
        scaleX: 1 - 0.04 * e,
        scaleY: 1 - 0.04 * e,
      };
    }
    case 'fly': {
      // Up, a fluttering hover, and back down.
      const lift = Math.sin(Math.PI * q);
      const flap = Math.sin(TAU * 5 * q);
      return {
        x: 0.03 * Math.sin(TAU * q) * e,
        y: -0.15 * lift * e + 0.02 * flap * e,
        rotate: 0.05 * Math.sin(TAU * 2 * q) * e,
        scaleX: 1 - 0.03 * e,
        scaleY: 1 + 0.04 * flap * e - 0.03 * e,
      };
    }
    case 'blastoff': {
      // A rumble, up and away, then gently back down to land.
      const rumble = 1 - ease(q, 0.15, 0.25);
      const up = ease(q, 0.2, 0.5) * (1 - ease(q, 0.55, 0.95));
      return {
        x: 0.008 * Math.sin(TAU * 18 * q) * rumble * e,
        y: -0.35 * up,
        rotate: 0,
        scaleX: 1 - 0.05 * up,
        scaleY: 1 + 0.08 * up,
      };
    }
    case 'drive': {
      // Off to one side over a bumpy road, past the middle the other way, and parked back in place.
      const x = 0.3 * Math.sin(TAU * q) * e;
      const bump = Math.abs(Math.sin(TAU * 5 * q));
      return { x, y: -0.015 * bump * e, rotate: 0.015 * Math.sin(TAU * 5 * q) * e, scaleX: 1, scaleY: 1 - 0.02 * bump * e };
    }
    case 'stomp': {
      // Four heavy steps, leaning left and right, squashing a little on each.
      const p = q * 4;
      const u = p - Math.floor(p);
      const side = Math.floor(p) % 2 === 0 ? 1 : -1;
      const step = Math.sin(Math.PI * u);
      const land = Math.pow(1 - step, 6);
      return {
        x: 0.03 * side * step * e,
        y: -0.05 * step * e,
        rotate: 0.08 * side * step * e,
        scaleX: 1 + 0.05 * land * e,
        scaleY: 1 - 0.06 * land * e,
      };
    }
    case 'sway': {
      // Rocking in the breeze from the stem.
      return { x: 0, y: 0, rotate: 0.1 * Math.sin(TAU * 1.5 * q) * e, scaleX: 1, scaleY: 1 + 0.02 * Math.sin(TAU * 3 * q) * e };
    }
    case 'buzz': {
      // A loop-the-loop with a buzzing jitter.
      return {
        x: 0.12 * Math.sin(TAU * 2 * q) * e,
        y: 0.07 * Math.sin(TAU * 4 * q) * e,
        rotate: 0.04 * Math.sin(TAU * 12 * q) * e,
        scaleX: 1 - 0.03 * e,
        scaleY: 1 - 0.03 * e,
      };
    }
    case 'dance':
    default: {
      // Three happy hops, wiggling left and right, stretching up and squashing on each landing.
      const p = q * 3;
      const u = p - Math.floor(p);
      const side = Math.floor(p) % 2 === 0 ? 1 : -1;
      const hop = Math.sin(Math.PI * u);
      const land = Math.pow(1 - hop, 6);
      return {
        x: 0,
        y: -0.1 * hop * e,
        rotate: 0.09 * side * hop * e,
        scaleX: 1 - 0.04 * hop * e + 0.06 * land * e,
        scaleY: 1 + 0.06 * hop * e - 0.08 * land * e,
      };
    }
  }
}
