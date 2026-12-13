export type ThemePalette =
  | "indigo"
  | "emerald"
  | "ocean"
  | "rose"
  | "amber"
  | "contrast";

export const THEME_PALETTES: ReadonlyArray<{
  id: ThemePalette;
  label: string;
  swatch: string;
}> = [
  { id: "indigo", label: "Indygo", swatch: "#4f46e5" },
  { id: "emerald", label: "Szmaragdowy", swatch: "#059669" },
  { id: "ocean", label: "Oceaniczny", swatch: "#0284c7" },
  { id: "rose", label: "Malinowy", swatch: "#e11d48" },
  { id: "amber", label: "Bursztynowy", swatch: "#b45309" },
  { id: "contrast", label: "Wysoki kontrast", swatch: "#1d4ed8" },
];

const THEME_KEY = "memora-theme";
const PALETTE_KEY = "memora-palette";

function isPalette(value: string | undefined): value is ThemePalette {
  return (
    value === "indigo" ||
    value === "emerald" ||
    value === "ocean" ||
    value === "rose" ||
    value === "amber" ||
    value === "contrast"
  );
}

/** Read the currently active dark mode and color palette from the DOM. */
export function getCurrentTheme(): { isDark: boolean; palette: ThemePalette } {
  const root = document.documentElement;
  const palette = isPalette(root.dataset.theme) ? root.dataset.theme : "indigo";
  return {
    isDark: root.classList.contains("dark"),
    palette,
  };
}

/** Toggle dark mode on the root element and persist it in localStorage. */
export function setDarkMode(isDark: boolean): void {
  document.documentElement.classList.toggle("dark", isDark);
  localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
}

/** Apply a color palette on the root element and persist it in localStorage. */
export function setThemePalette(palette: ThemePalette): void {
  document.documentElement.dataset.theme = palette;
  localStorage.setItem(PALETTE_KEY, palette);
}
