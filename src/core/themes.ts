import type { ColorMode, ThemeName } from "./types.js";

export interface ThemePalette {
  readonly page: string;
  readonly surface: string;
  readonly raised: string;
  readonly text: string;
  readonly muted: string;
  readonly border: string;
  readonly accent: string;
}

export const themeNames: readonly ThemeName[] = [
  "obsidian", "slate", "ocean", "forest", "sage", "lavender", "plum", "rose", "sand", "copper", "arctic", "mono",
];

export const themePalettes: Readonly<Record<ThemeName, Readonly<Record<ColorMode, ThemePalette>>>> = {
  obsidian: {
    dark: { page: "#1B2028", surface: "#111416", raised: "#171A1F", text: "#E9EDF2", muted: "#8B96A5", border: "#343A42", accent: "#ED075B" },
    light: { page: "#F4F6F8", surface: "#FFFFFF", raised: "#EDF0F4", text: "#1D232B", muted: "#687384", border: "#D8DEE6", accent: "#D80650" },
  },
  slate: {
    dark: { page: "#1C2430", surface: "#121923", raised: "#1A2431", text: "#E8EEF7", muted: "#91A0B4", border: "#344153", accent: "#6D9EFF" },
    light: { page: "#F2F5FA", surface: "#FFFFFF", raised: "#EAF0F7", text: "#202B3A", muted: "#68788E", border: "#D6DFEA", accent: "#386FD6" },
  },
  ocean: {
    dark: { page: "#14252B", surface: "#0E1B20", raised: "#17262B", text: "#E2F2F3", muted: "#89A9AE", border: "#2D454B", accent: "#35C4C2" },
    light: { page: "#EFF8F8", surface: "#FFFFFF", raised: "#E5F2F2", text: "#18363B", muted: "#638287", border: "#D0E3E4", accent: "#087F83" },
  },
  forest: {
    dark: { page: "#18271F", surface: "#101A14", raised: "#19251D", text: "#E7F1E9", muted: "#91A99A", border: "#34483A", accent: "#65C98B" },
    light: { page: "#F1F7F1", surface: "#FFFFFF", raised: "#E8F1E9", text: "#203B2A", muted: "#6A8371", border: "#D5E3D7", accent: "#287A49" },
  },
  sage: {
    dark: { page: "#252923", surface: "#191D17", raised: "#242920", text: "#ECEFE5", muted: "#A1A78F", border: "#41483B", accent: "#B6C77A" },
    light: { page: "#F6F7F0", surface: "#FFFFFF", raised: "#EEF0E6", text: "#30382A", muted: "#777F68", border: "#DEE2D2", accent: "#687B37" },
  },
  lavender: {
    dark: { page: "#242033", surface: "#171426", raised: "#252137", text: "#EEEAF8", muted: "#AAA0C3", border: "#403854", accent: "#B69AFF" },
    light: { page: "#F6F3FC", surface: "#FFFFFF", raised: "#EEE9F7", text: "#302747", muted: "#7C718F", border: "#E0D9EF", accent: "#7655C7" },
  },
  plum: {
    dark: { page: "#2A1D29", surface: "#1B121B", raised: "#2A1D29", text: "#F2E8F0", muted: "#B49AAE", border: "#493447", accent: "#D28AC0" },
    light: { page: "#FBF3F9", surface: "#FFFFFF", raised: "#F4EAF2", text: "#3B2637", muted: "#896F83", border: "#EAD8E6", accent: "#A44988" },
  },
  rose: {
    dark: { page: "#2B2024", surface: "#1D1519", raised: "#2B2024", text: "#F5E9EC", muted: "#B49A9F", border: "#4A363D", accent: "#F18AA5" },
    light: { page: "#FFF5F6", surface: "#FFFFFF", raised: "#F9E9ED", text: "#402B31", muted: "#92777D", border: "#EED9DE", accent: "#C64F70" },
  },
  sand: {
    dark: { page: "#29251E", surface: "#1C1914", raised: "#29251E", text: "#F3EEE3", muted: "#B4A78F", border: "#494235", accent: "#E3B45F" },
    light: { page: "#FAF6EC", surface: "#FFFFFF", raised: "#F2EBDD", text: "#3C3325", muted: "#8B7B61", border: "#E8DECA", accent: "#A66B16" },
  },
  copper: {
    dark: { page: "#29211D", surface: "#1B1512", raised: "#29211D", text: "#F1E9E3", muted: "#B19B8D", border: "#49382F", accent: "#D98B61" },
    light: { page: "#FAF4EF", surface: "#FFFFFF", raised: "#F2E8E1", text: "#3D2B22", muted: "#8D7466", border: "#E9D9CF", accent: "#A8532C" },
  },
  arctic: {
    dark: { page: "#1C2830", surface: "#111C23", raised: "#1C2A32", text: "#EAF4F8", muted: "#94AAB5", border: "#354953", accent: "#69C8E8" },
    light: { page: "#F1FAFD", surface: "#FFFFFF", raised: "#E6F3F8", text: "#203743", muted: "#6F8792", border: "#D5E8EF", accent: "#1685AA" },
  },
  mono: {
    dark: { page: "#17191C", surface: "#101214", raised: "#1B1E22", text: "#F0F1F2", muted: "#9A9EA3", border: "#34383D", accent: "#C4C8CD" },
    light: { page: "#F5F5F5", surface: "#FFFFFF", raised: "#EBECEE", text: "#202226", muted: "#70747A", border: "#DADCE0", accent: "#565B62" },
  },
};

export function applyTheme(element: HTMLElement, theme: ThemeName, mode: ColorMode): void {
  const palette = themePalettes[theme][mode];
  const channels = palette.accent.match(/^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
  const luminance = channels
    ? channels.slice(1).map((channel) => Number.parseInt(channel ?? "00", 16) / 255).reduce((sum, channel) => sum + channel * channel, 0) / 3
    : 0;
  element.dataset["theme"] = theme;
  element.dataset["colorMode"] = mode;
  element.style.colorScheme = mode;
  element.style.setProperty("--zurvan-page", palette.page);
  element.style.setProperty("--zurvan-surface", palette.surface);
  element.style.setProperty("--zurvan-raised", palette.raised);
  element.style.setProperty("--zurvan-text", palette.text);
  element.style.setProperty("--zurvan-muted", palette.muted);
  element.style.setProperty("--zurvan-border", palette.border);
  element.style.setProperty("--zurvan-accent", palette.accent);
  element.style.setProperty("--zurvan-on-accent", luminance > 0.48 ? "#17191C" : "#FFFFFF");
  element.style.setProperty("--zurvan-soft", `color-mix(in srgb, ${palette.accent} 16%, ${palette.surface})`);
  element.style.setProperty("--zurvan-hover", `color-mix(in srgb, ${palette.accent} 9%, ${palette.surface})`);
  element.style.setProperty("--zurvan-range", `color-mix(in srgb, ${palette.accent} 28%, ${palette.surface})`);
  element.style.setProperty("--zurvan-accent-muted", `color-mix(in srgb, ${palette.accent} 72%, ${palette.muted})`);
  element.style.setProperty("--zurvan-shadow", mode === "dark" ? "#00000066" : "#26324720");
}
