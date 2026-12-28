import { en, type Strings } from './en';

/** U.K., Irish, Australian, New Zealand and South African English: "colour". Only the differences from en. */
export const enGB: Strings = {
  ...en,
  home: { ...en.home, color: 'Colour', numbers: 'Colour by Number' },
  pick: {
    ...en.pick,
    color: 'Pick something fun to colour',
    numbers: 'Pick a picture to colour by number',
  },
  play: { ...en.play, numbers: 'Colour by number', reveal: 'Rub to see the colours', colorIt: 'Colour it!' },
  say: {
    ...en.say,
    nowColorIt: 'Now colour it',
    coloringPage: (title: string) => `${title} colouring page`,
    backToColoring: 'Back to colouring',
    finishes: { ...en.say.finishes, plain: 'Colours', glitter: 'Glitter colours' },
    makeColor: 'Make my own colour',
    myColor: 'My colour',
    colorField: 'Rainbow. Touch it to choose a colour',
    useColor: 'Paint with this colour',
    closeColors: 'Close the colours',
  },
  settings: { ...en.settings, reviewTitle: 'Enjoying Little Color World?' },
  myPages: {
    ...en.myPages,
    settingDetail: "Turn photos of your child's drawings into pages to colour. Off until you turn it on. Photos stay on this device.",
    deleteAllBody: "Every page made from a photo, and your child's colouring of them, will be deleted. This can't be undone.",
    intro: 'Take a photo of a drawing or a blank colouring sheet. It becomes a page your child can colour. The photo stays on this device.',
    parts: (n: number) => (n === 1 ? '1 part to colour' : `${n} parts to colour`),
    partsHint: 'Each colour is one part your child can paint.',
    coloured: 'This sheet looks coloured in already. A blank sheet works best.',
    deleteBody: "The page and your child's colouring of it will be deleted. This can't be undone.",
  },
};
