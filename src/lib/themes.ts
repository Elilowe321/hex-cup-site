// The four looks. Every page reads its colours, fonts and shapes from here,
// so a look applies to the whole site at once.

function hexPattern(color: string, alpha: string): string {
  return (
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='28' height='49' viewBox='0 0 28 49'%3E" +
    `%3Cpath fill='${color}' fill-opacity='${alpha}' d='M13.99 9.25l13 7.5v15l-13 7.5L1 31.75v-15l12.99-7.5zM3 17.9v12.7l10.99 6.34 11-6.35V17.9l-11-6.34L3 17.9z` +
    'M0 15l12.98-7.5V0h-2v6.35L0 12.69v2.3zm0 18.5L12.98 41v8h-2v-6.85L0 35.81v-2.3zM15 0v7.5L27.99 15H28v-2.31h-.01L17 6.35V0h-2z' +
    "m0 49v-8l12.99-7.5H28v2.31h-.01L17 42.15V49h-2z'/%3E%3C/svg%3E\")"
  );
}

export type LookId = 'clean' | 'pop' | 'night' | 'beach';

export type Theme = {
  id: LookId;
  name: string;
  c: {
    ground: string;
    card: string;
    ink: string;
    muted: string;
    line: string;
    lineStrong: string;
    accent: string;
    control: string; // unselected option buttons
    selectedBg: string;
    selectedInk: string;
    selectedBorder: string;
    ctaBg: string; // main button on a page
    ctaInk: string;
    summaryBg: string; // the "your build" / order summary card
    summaryInk: string;
    summaryNote: string;
    summaryLine: string;
    buyBg: string; // button inside the summary card
    buyInk: string;
    stage: string; // behind the 3D cup
    error: string;
  };
  font: { display: string; heading: string; body: string; medium: string; semi: string; button: string };
  upper: boolean; // headings and main buttons in capitals
  h1: number;
  h2: number;
  r: { card: number; control: number; button: number; pill: number };
  cardBorder: number;
  controlBorder: number;
  cardShadow?: string;
  controlShadow?: string;
  buttonShadow?: string;
  pressShift: number; // how far a pressed button moves, in px
  stageImage: string; // CSS background-image for the stage (web)
  groundImage?: string; // CSS background-image for the page (web)
};

const baseFont = {
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
};

export const THEMES: Record<LookId, Theme> = {
  clean: {
    id: 'clean',
    name: 'Clean',
    c: {
      ground: '#F3F5F7', card: '#FFFFFF', ink: '#14181D', muted: '#4A5560',
      line: '#D5DAE0', lineStrong: '#AEB7C0', accent: '#F2C417',
      control: '#FFFFFF', selectedBg: '#14181D', selectedInk: '#FFFFFF', selectedBorder: '#14181D',
      ctaBg: '#14181D', ctaInk: '#FFFFFF',
      summaryBg: '#14181D', summaryInk: '#FFFFFF', summaryNote: '#C9D1D9', summaryLine: '#3A4652',
      buyBg: '#F2C417', buyInk: '#14181D',
      stage: '#EEF1F4', error: '#B3261E',
    },
    font: { ...baseFont, display: 'SpaceGrotesk_700Bold', heading: 'SpaceGrotesk_700Bold', button: 'Inter_600SemiBold' },
    upper: false, h1: 32, h2: 19,
    r: { card: 16, control: 10, button: 12, pill: 22 },
    cardBorder: 1, controlBorder: 1, pressShift: 0,
    stageImage: 'linear-gradient(#FAFBFC, #E6EAEE)',
  },
  pop: {
    id: 'pop',
    name: 'Pop',
    c: {
      ground: '#FFF3D1', card: '#FFFDF6', ink: '#17130A', muted: '#4D452F',
      line: '#17130A', lineStrong: '#17130A', accent: '#F2C417',
      control: '#FFFDF6', selectedBg: '#F2C417', selectedInk: '#17130A', selectedBorder: '#17130A',
      ctaBg: '#F2C417', ctaInk: '#17130A',
      summaryBg: '#FF5A3C', summaryInk: '#17130A', summaryNote: '#2A1208', summaryLine: '#17130A',
      buyBg: '#F2C417', buyInk: '#17130A',
      stage: '#7CC4F0', error: '#8C1A0F',
    },
    font: { ...baseFont, display: 'ArchivoBlack_400Regular', heading: 'ArchivoBlack_400Regular', button: 'ArchivoBlack_400Regular' },
    upper: true, h1: 34, h2: 17,
    r: { card: 18, control: 10, button: 12, pill: 22 },
    cardBorder: 3, controlBorder: 3, pressShift: 3,
    cardShadow: '6px 6px 0 #17130A', controlShadow: '3px 3px 0 #17130A', buttonShadow: '4px 4px 0 #17130A',
    stageImage: hexPattern('%2317130A', '.07'),
    groundImage: hexPattern('%2317130A', '.07'),
  },
  night: {
    id: 'night',
    name: 'Night',
    c: {
      ground: '#0D1014', card: '#171C23', ink: '#F2F4F7', muted: '#A9B3BF',
      line: '#2A323D', lineStrong: '#4A5767', accent: '#F2C417',
      control: '#171C23', selectedBg: '#F2C417', selectedInk: '#14181D', selectedBorder: '#F2C417',
      ctaBg: '#F2C417', ctaInk: '#14181D',
      summaryBg: '#F2C417', summaryInk: '#14181D', summaryNote: '#3A2F00', summaryLine: '#14181D',
      buyBg: '#14181D', buyInk: '#FFFFFF',
      stage: '#1A2029', error: '#FF8A80',
    },
    font: { ...baseFont, display: 'SpaceGrotesk_700Bold', heading: 'SpaceGrotesk_700Bold', button: 'Inter_600SemiBold' },
    upper: false, h1: 34, h2: 19,
    r: { card: 16, control: 10, button: 12, pill: 22 },
    cardBorder: 1, controlBorder: 1, pressShift: 0,
    stageImage:
      hexPattern('%23FFFFFF', '.05') +
      ', radial-gradient(ellipse 60% 55% at 50% 62%, #3A4553 0, #1A2029 55%, #0A0D11 100%)',
  },
  beach: {
    id: 'beach',
    name: 'Beach',
    c: {
      ground: '#FFF4E3', card: '#FFFFFF', ink: '#1D2B3A', muted: '#52606E',
      line: '#F1DEC6', lineStrong: '#C9AE8C', accent: '#FF7A59',
      control: '#FFFFFF', selectedBg: '#1D2B3A', selectedInk: '#FFFFFF', selectedBorder: '#1D2B3A',
      ctaBg: '#FF7A59', ctaInk: '#1D2B3A',
      summaryBg: '#1D2B3A', summaryInk: '#FFFFFF', summaryNote: '#C9D1D9', summaryLine: '#41566B',
      buyBg: '#FF7A59', buyInk: '#1D2B3A',
      stage: '#D2F0F5', error: '#B3261E',
    },
    font: { ...baseFont, display: 'LilitaOne_400Regular', heading: 'LilitaOne_400Regular', button: 'Inter_600SemiBold' },
    upper: false, h1: 40, h2: 21,
    r: { card: 24, control: 24, button: 26, pill: 24 },
    cardBorder: 0, controlBorder: 1, pressShift: 0,
    cardShadow: '0 10px 28px rgba(29, 43, 58, 0.10)',
    stageImage:
      'radial-gradient(circle at 80% 20%, #FFE58A 0, #FFE58A 7%, rgba(255,229,138,0) 7.4%), ' +
      'linear-gradient(180deg, #7FD0EA 0%, #D2F0F5 56%, #F7DFB6 56%, #EFC98F 100%)',
  },
};

export const LOOK_IDS: LookId[] = ['clean', 'pop', 'night', 'beach'];
