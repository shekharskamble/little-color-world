/**
 * Vector icons on a 48×48 grid, drawn with Skia (src/ui/Icon.tsx). Strokes by
 * default; `fill: true` paints a solid shape. Kept as plain path data so new
 * icons need no asset pipeline or extra dependency.
 *
 * `color` gives a path its own colour (the multi-colour toy icons); 'accent'
 * takes the Icon's `accent` prop, e.g. the colour the child has picked.
 * Paths without one use the Icon's `color`.
 */
export type IconPath = { d: string; fill?: boolean; color?: string };

const circle = (x: number, y: number, r: number) => `M${x - r} ${y} A${r} ${r} 0 1 0 ${x + r} ${y} A${r} ${r} 0 1 0 ${x - r} ${y} Z`;

const PAIL = 'M10 14 L28 5 L38 25 L20 34 Z';
const PAIL_RIM = 'M10 14 L28 5 L30 9 L12 18 Z';
const DROP = 'M33 32 C29 38 31 44 36 44 C41 44 43 38 39 32 L36 27 Z';
const HANDLE = 'M37 4 L44 11 L29 27 L22 20 Z';
const FERRULE = 'M22 20 L29 27 L26.5 29.5 L19.5 22.5 Z';
const TIP = 'M19.5 22.5 C13 23 8 30 8 41 C18 41 25 36 26.5 29.5 Z';
/** A closed shape drawn upright (tip at the bottom), turned 45° about the centre so it leans like the brush. */
const tilt = (pts: readonly (readonly [number, number])[]) =>
  'M' + pts.map(([x, y]) => `${(24 + (x - 24 - (y - 24)) * Math.SQRT1_2).toFixed(1)} ${(24 + (x - 24 + (y - 24)) * Math.SQRT1_2).toFixed(1)}`).join(' L') + ' Z';
const CRAYON_BODY = tilt([[17, 6], [31, 6], [31, 38], [17, 38]]);
const CRAYON_WRAP = tilt([[17, 14], [31, 14], [31, 32], [17, 32]]);
const CRAYON_LABEL = tilt([[20, 20], [28, 20], [28, 26], [20, 26]]);
const CRAYON_TIP = tilt([[18, 38], [30, 38], [24, 47]]);
const ERASER_TOP = 'M15 22 L23 13 L39 27 L31 35 Z';
const ERASER_SLEEVE = 'M7 31 L15 22 L31 35 L27 40 H16 Z';
const PALETTE = 'M24 6 C34 6 42 13 42 22 C42 28 36 28 33 28 C29 28 28 32 30 35 C32 39 29 42 24 42 C14 42 6 34 6 24 C6 14 14 6 24 6 Z';

/** The printer's body: a rounded box. */
const PRINTER = 'M9 14 H39 A6 6 0 0 1 45 20 V29 A6 6 0 0 1 39 35 H9 A6 6 0 0 1 3 29 V20 A6 6 0 0 1 9 14 Z';

export const ICONS = {
  back: [{ d: 'M29 11 L16 24 L29 37' }],
  next: [{ d: 'M19 11 L32 24 L19 37' }],
  up: [{ d: 'M11 29 L24 16 L37 29' }],
  down: [{ d: 'M11 19 L24 32 L37 19' }],
  undo: [{ d: 'M17 10 L8 19 L17 28' }, { d: 'M8 19 H28 A9.5 9.5 0 0 1 28 38 H22' }],
  redo: [{ d: 'M31 10 L40 19 L31 28' }, { d: 'M40 19 H20 A9.5 9.5 0 0 0 20 38 H26' }],
  /** Start over: redo's arrowhead and shaft at the top, with the loop carried three-quarters of the way round. */
  reset: [{ d: 'M34 12 H24 A15 15 0 1 0 39 27' }, { d: 'M26 4 L34 12 L26 20' }],
  close: [{ d: 'M14 14 L34 34 M34 14 L14 34' }],
  check: [{ d: 'M10 25 L20 35 L38 14' }],
  plus: [{ d: 'M24 9 V39 M9 24 H39' }],
  lock: [{ d: 'M12 22 H36 V39 H12 Z' }, { d: 'M17 22 V17 A7 7 0 0 1 31 17 V22' }],
  gift: [{ d: 'M9 21 H39 V40 H9 Z' }, { d: 'M6 14 H42 V21 H6 Z' }, { d: 'M24 14 V40' }, { d: 'M24 14 C19 6 13 8 15 12 C16 14 24 14 24 14 M24 14 C29 6 35 8 33 12 C32 14 24 14 24 14' }],
  eraser: [{ d: 'M7 31 L23 13 L39 27 L27 40 H16 Z' }, { d: 'M15 22 L31 35' }],
  palette: [
    { d: 'M24 6 C34 6 42 13 42 22 C42 28 36 28 33 28 C29 28 28 32 30 35 C32 39 29 42 24 42 C14 42 6 34 6 24 C6 14 14 6 24 6 Z' },
  ],
  trace: [{ d: 'M8 41 L21 8 L34 41 M13 29 H29' }, { d: 'M36 12 L43 5 M33 18 L40 11' }],
  // A "1" and a "2": Color by Number.
  number: [{ d: 'M8 15 L15 9 V39' }, { d: 'M8 39 H22' }, { d: 'M25 16 C25 6 41 6 41 16 C41 25 26 30 25 39 H42' }],
  draw: [{ d: 'M5 32 C11 15 18 15 20 27 C22 39 30 38 32 26 C34 17 39 15 43 20' }],
  gallery: [{ d: 'M6 9 H42 V39 H6 Z' }, { d: 'M10 35 L19 24 L26 31 L31 26 L38 35 Z', fill: true }, { d: 'M29 17 A4 4 0 1 0 37 17 A4 4 0 1 0 29 17 Z', fill: true }],
  star: [{ d: 'M24 5 L29.5 17 L42.5 18.5 L32.5 27 L35.5 40 L24 33 L12.5 40 L15.5 27 L5.5 18.5 L18.5 17 Z', fill: true }],
  search: [{ d: 'M8 20 A12 12 0 1 0 32 20 A12 12 0 1 0 8 20 Z' }, { d: 'M29 29 L41 41' }],
  /** Two beamed eighth notes: the home music is on (src/features/music/MusicButton.tsx). */
  music: [
    { d: 'M20 37 V12 L38 8 V33' },
    { d: 'M20 10 L38 6 L38 13 L20 17 Z', fill: true },
    { d: circle(15, 37, 5.5), fill: true },
    { d: circle(33, 33, 5.5), fill: true },
  ],
  /** The same notes, crossed out: the home music is off. */
  musicOff: [
    { d: 'M20 37 V12 L38 8 V33' },
    { d: 'M20 10 L38 6 L38 13 L20 17 Z', fill: true },
    { d: circle(15, 37, 5.5), fill: true },
    { d: circle(33, 33, 5.5), fill: true },
    { d: 'M7 7 L41 41' },
  ],
  /** Delete the last digit (the parental gate's keypad): a key shape pointing left, with a cross. */
  backspace: [{ d: 'M17 11 H41 V37 H17 L6 24 Z' }, { d: 'M24 18 L34 30 M34 18 L24 30' }],
  /** A chunky six-tooth gear (owner 2026-12-05: fewer ridges): the grown-ups' Settings, behind the parental gate (src/features/settings). */
  settings: [
    { d: 'M19.5 10.7 L19.9 5.5 L28.1 5.5 L28.5 10.7 L33.3 13.5 L38.0 11.1 L42.1 18.3 L37.7 21.2 L37.7 26.8 L42.1 29.7 L38.0 36.9 L33.3 34.5 L28.5 37.3 L28.1 42.5 L19.9 42.5 L19.5 37.3 L14.7 34.5 L10.0 36.9 L5.9 29.7 L10.3 26.8 L10.3 21.2 L5.9 18.3 L10.0 11.1 L14.7 13.5 Z' },
    { d: circle(24, 24, 6.5) },
  ],
  /** Paint bucket: a tipped pail pouring a drop. */
  bucket: [{ d: 'M8 20 L22 7 L38 23 L24 36 Z' }, { d: 'M8 20 C4 24 6 30 11 31' }, { d: 'M33 30 C29 36 31 42 36 42 C41 42 42 36 38 30 L36 27 Z', fill: true }],
  /** Paintbrush: a slanted handle with a round, painted tip. */
  brush: [{ d: 'M41 7 L24 26' }, { d: 'M22 24 C15 24 10 30 10 41 C20 41 27 36 27 29 Z', fill: true }],
  /** Toy camera: a rounded body, a big friendly lens and a flash dot. */
  camera: [
    { d: 'M5 17 C5 14.5 7 13 9.5 13 H15 L18.5 7.5 H29.5 L33 13 H38.5 C41 13 43 14.5 43 17 V36 C43 38.5 41 40.5 38.5 40.5 H9.5 C7 40.5 5 38.5 5 36 Z' },
    { d: 'M15 26.5 A9 9 0 1 0 33 26.5 A9 9 0 1 0 15 26.5 Z' },
    { d: 'M35 18.5 A2.2 2.2 0 1 0 39.4 18.5 A2.2 2.2 0 1 0 35 18.5 Z', fill: true },
  ],
  // Multi-colour sticker icons for the coloring tools: flat fills first, then the ink outline on top. 'accent' parts
  // show the paint the child has picked.
  /** Lavender pail tipping over, pouring a drop of the chosen colour. */
  bucketColor: [
    { d: PAIL, fill: true, color: '#8C8CF2' },
    { d: PAIL_RIM, fill: true, color: '#B3B3FF' },
    { d: DROP, fill: true, color: 'accent' },
    { d: PAIL },
    { d: PAIL_RIM },
    { d: 'M20 34 C13 36 8 31 10 25' },
    { d: DROP },
  ],
  /** Paintbrush: wooden handle, silver band and a tip dipped in the chosen colour. */
  brushColor: [
    { d: HANDLE, fill: true, color: '#F2A65A' },
    { d: FERRULE, fill: true, color: '#C3CBD6' },
    { d: TIP, fill: true, color: 'accent' },
    { d: HANDLE },
    { d: FERRULE },
    { d: TIP },
  ],
  /** Wax crayon in the chosen colour with a white paper wrapper. */
  crayonColor: [
    { d: CRAYON_BODY, fill: true, color: 'accent' },
    { d: CRAYON_TIP, fill: true, color: 'accent' },
    { d: CRAYON_WRAP, fill: true, color: '#FFFFFF' },
    { d: CRAYON_LABEL, fill: true, color: 'accent' },
    { d: CRAYON_BODY },
    { d: CRAYON_WRAP },
    { d: CRAYON_TIP },
  ],
  /** Free Drawing's free-form tool (owner 2026-12-28): just the wavy ink line. */
  freeFormColor: [{ d: 'M5 30 C9 18 14 18 16 27 C18 36 23 36 25 26 C27 17 32 16 35 24 C37 30 40 30 44 25' }],
  /** Pink and blue school eraser. */
  eraserColor: [
    { d: ERASER_TOP, fill: true, color: '#FF8FB8' },
    { d: ERASER_SLEEVE, fill: true, color: '#4CC9F0' },
    { d: 'M7 31 L23 13 L39 27 L27 40 H16 Z' },
    { d: 'M15 22 L31 35' },
  ],
  /** Wooden palette with four blobs of paint. */
  paletteColor: [
    { d: PALETTE, fill: true, color: '#F2C29B' },
    { d: circle(16, 17, 4), fill: true, color: '#E8453C' },
    { d: circle(26, 13, 4), fill: true, color: '#FFC93C' },
    { d: circle(34, 19, 3.6), fill: true, color: '#3A7BEB' },
    { d: circle(14, 28, 3.6), fill: true, color: '#3DBE6B' },
    { d: PALETTE },
  ],
  /**
   * A friendly printer (owner 2026-12-29: a kid-friendly print button that matches the app; chosen from several drawn at
   * button size): a sheet going in at the top, a rounded sky-blue body, and a big sheet coming out with a pink heart.
   */
  printColor: [
    { d: 'M14 14 V4 H34 V14 Z', fill: true, color: '#FFFFFF' },
    { d: 'M14 14 V4 H34 V14' },
    { d: PRINTER, fill: true, color: '#7FC8F8' },
    { d: PRINTER },
    // The sheet coming out, drawn over the printer so no line crosses it, big enough for its heart to read.
    { d: 'M11 25 H37 V46 H11 Z', fill: true, color: '#FFFFFF' },
    { d: 'M24 42 C14.5 35.5 16 28 24 31.5 C32 28 33.5 35.5 24 42 Z', fill: true, color: '#FF6FB1' },
    { d: 'M11 25 H37 V46 H11 Z' },
  ],
} as const satisfies Record<string, readonly IconPath[]>;

export type IconName = keyof typeof ICONS;
