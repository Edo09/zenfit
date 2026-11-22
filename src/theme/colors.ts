import { useThemeScheme } from "./theme-store";

/**
 * Raw color constants mirroring the CSS tokens in src/global.css.
 * Only for places className can't reach: navigation options,
 * placeholderTextColor, ActivityIndicator/icon/RefreshControl colors.
 *
 * GENERATED-IN-SPIRIT: global.css, theme-overrides.css and the gluestack
 * config carry the same values. Change all four together.
 *
 * Scheme-aware: components read the palette via useColors(), which follows
 * the effective scheme (RN Appearance, plus the web override — see
 * theme-store.ts). There is deliberately no static `colors` export — every
 * consumer must go through the hook so no site can silently stay light-only.
 *
 * ASCENT palette — built from the ZYRON mark (Zyron Blue chevrons on black).
 * Token names are kept from earlier eras — brandDark is the CANVAS color,
 * brandLight the INK color, in both schemes.
 *
 * Systemic rules:
 *  1. brandPrimary is ZYRON COBALT (#1A56F0) — a FILL. Text/icons ON it are
 *     onAccent (white). Cobalt is spent on ONE big field per screen plus
 *     actions; everything else stays neutral.
 *  2. As a foreground (text/icons on the canvas) use brandPrimaryDark: the
 *     cobalt itself on light, a lifted #6C97FF on dark (cobalt is only 3.4:1
 *     on the dark canvas).
 *  3. brandAccent is VIOLET and marks AI features only.
 *  4. macroProtein/Carbs/Fat are the plate colors: cobalt / sun / coral.
 *  5. fieldDeep / fieldTint are tone-on-tone shapes drawn on a cobalt field.
 */
const lightPalette = {
    brandPrimary: "#1a56f0",
    brandPrimaryDark: "#1a56f0",
    brandPrimarySoft: "#e7edff",
    brandSecondary: "#2f62f2",
    brandBlue: "#1a56f0",
    fieldDeep: "#0b3fd4",
    fieldTint: "#3d74ff",
    brandAccent: "#7a2fe0",
    brandAccentSoft: "#f1e9ff",
    brandAccentBorder: "rgba(122, 47, 224, 0.3)",
    brandDark: "#f5f5f2",
    brandLight: "#0d0e12",
    onAccent: "#ffffff",
    surface: "#ffffff",
    surfaceElevated: "#ecece7",
    surfaceSunken: "#f9f9f6",
    contentPrimary: "#0d0e12",
    contentSecondary: "#4f525b",
    contentTertiary: "#6a6d76",
    contentMuted: "#9a9da5",
    border: "#e3e3dd",
    borderStrong: "#cdcdc5",
    heroFrom: "#0d0e12",
    heroTo: "#0d0e12",
    onHero: "#f5f6f8",
    onHeroDim: "rgba(245, 246, 248, 0.62)",
    heroTrack: "rgba(245, 246, 248, 0.14)",
    onFieldDim: "rgba(255, 255, 255, 0.86)",
    success: "#12935a",
    successSoft: "rgba(18, 147, 90, 0.12)",
    error: "#d93a3a",
    errorSoft: "rgba(217, 58, 58, 0.1)",
    warning: "#b97300",
    warningSoft: "rgba(185, 115, 0, 0.12)",
    info: "#1a56f0",
    infoSoft: "rgba(26, 86, 240, 0.1)",
    white: "#ffffff",
    webGutter: "#e6e6e0",
    macroProtein: "#1a56f0",
    macroCarbs: "#f0a400",
    macroFat: "#f25c3a",
    headerGradFrom: "#f5f5f2",
    headerGradTo: "#f5f5f2",
};

export type Palette = { [K in keyof typeof lightPalette]: string };
export type PaletteColor = keyof Palette;

const darkPalette: Palette = {
    brandPrimary: "#1a56f0",
    brandPrimaryDark: "#6c97ff",
    brandPrimarySoft: "#0f1c45",
    brandSecondary: "#6c97ff",
    brandBlue: "#4f86ff",
    fieldDeep: "#0b3fd4",
    fieldTint: "#3d74ff",
    brandAccent: "#b48bff",
    brandAccentSoft: "#1e1433",
    brandAccentBorder: "rgba(180, 139, 255, 0.35)",
    brandDark: "#050506",
    brandLight: "#f2f3f5",
    onAccent: "#ffffff",
    surface: "#101114",
    surfaceElevated: "#1c1e24",
    surfaceSunken: "#16181c",
    contentPrimary: "#f2f3f5",
    contentSecondary: "#b0b3bd",
    contentTertiary: "#8e929d",
    contentMuted: "#5e626d",
    border: "#202228",
    borderStrong: "#32353d",
    heroFrom: "#17181d",
    heroTo: "#17181d",
    onHero: "#f5f6f8",
    onHeroDim: "rgba(245, 246, 248, 0.62)",
    heroTrack: "rgba(245, 246, 248, 0.14)",
    onFieldDim: "rgba(255, 255, 255, 0.86)",
    success: "#3ddc97",
    successSoft: "rgba(61, 220, 151, 0.14)",
    error: "#ff6b6b",
    errorSoft: "rgba(255, 107, 107, 0.15)",
    warning: "#ffc21a",
    warningSoft: "rgba(255, 194, 26, 0.15)",
    info: "#6c97ff",
    infoSoft: "rgba(108, 151, 255, 0.16)",
    white: "#ffffff",
    webGutter: "#000000",
    macroProtein: "#6c97ff",
    macroCarbs: "#ffc21a",
    macroFat: "#ff7a59",
    headerGradFrom: "#050506",
    headerGradTo: "#050506",
};

export const palettes: { light: Palette; dark: Palette } = {
  light: lightPalette,
  dark: darkPalette,
};

export function useColors(): Palette {
  // useThemeScheme (not RN useColorScheme): on web an explicit toggle can't
  // reach Appearance, so the effective scheme lives in the theme store.
  const scheme = useThemeScheme();
  return palettes[scheme];
}
