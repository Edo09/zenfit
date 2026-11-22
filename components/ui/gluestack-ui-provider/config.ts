import { vars } from 'nativewind';

// Ascent palette bridged to gluestack semantic tokens (RGB triplets).
// NATIVE: these vars() maps are NOT the switching mechanism — the dark
// scheme lives in src/global.css (@media prefers-color-scheme, driven by
// RN Appearance). These maps matter on WEB, where index.web.tsx emits them
// as :root{}/.dark{} blocks for the class-based toggle.
// Keep in sync with src/global.css.
// NOTE: --primary is the cobalt FILL, so --primary-foreground is white.
const ascentLight = {
  '--primary': '26 86 240',
  '--primary-foreground': '255 255 255',
  '--card': '255 255 255',
  '--secondary': '47 98 242',
  '--secondary-foreground': '255 255 255',
  '--background': '245 245 242',
  '--popover': '255 255 255',
  '--popover-foreground': '13 14 18',
  '--muted': '236 236 231',
  '--muted-foreground': '106 109 118',
  '--destructive': '217 58 58',
  '--foreground': '13 14 18',
  '--input': '236 236 231',
  '--ring': '205 205 197',
  '--accent': '236 236 231',
  '--accent-foreground': '13 14 18',
  '--border': '227 227 221', // border #e3e3dd
};

const ascentDark = {
  '--primary': '26 86 240',
  '--primary-foreground': '255 255 255',
  '--card': '16 17 20',
  '--secondary': '108 151 255',
  '--secondary-foreground': '5 5 6',
  '--background': '5 5 6',
  '--popover': '16 17 20',
  '--popover-foreground': '242 243 245',
  '--muted': '28 30 36',
  '--muted-foreground': '142 146 157',
  '--destructive': '255 107 107',
  '--foreground': '242 243 245',
  '--input': '28 30 36',
  '--ring': '50 53 61',
  '--accent': '28 30 36',
  '--accent-foreground': '242 243 245',
  '--border': '32 34 40', // border #202228
};

export const colors = {
  light: ascentLight,
  dark: ascentDark,
};

// Config for nativewind vars() - used by provider
export const config = {
  light: vars(colors.light),
  dark: vars(colors.dark),
};
