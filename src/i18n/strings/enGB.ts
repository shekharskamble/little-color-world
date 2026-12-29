import { en, type Strings } from './en';

/** U.K., Irish, Australian, New Zealand and South African English: "colour". Only the differences from en. */
export const enGB: Strings = {
  ...en,
  home: { ...en.home, color: 'Colour', numbers: 'Colour by Number' },
  pick: {
    ...en.pick,
    color: 'Pick something fun to colour',
    numbers: 'Pick a picture to colour by number',
    draw: 'Draw something, then colour it',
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
  print: { ...en.print, colour: 'Print in colour' },
};
