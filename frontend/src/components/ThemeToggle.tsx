import { useState } from "react";
import { Check, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  THEME_PALETTES,
  getCurrentTheme,
  setDarkMode,
  setThemePalette,
  type ThemePalette,
} from "@/lib/theme";

export function ThemeToggle() {
  const [theme, setTheme] = useState(getCurrentTheme);

  const activePalette =
    THEME_PALETTES.find((item) => item.id === theme.palette) ?? THEME_PALETTES[0];

  function handleModeChange(isDark: boolean) {
    setDarkMode(isDark);
    setTheme((prev) => ({ ...prev, isDark }));
  }

  function handlePaletteChange(palette: ThemePalette) {
    setThemePalette(palette);
    setTheme((prev) => ({ ...prev, palette }));
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label="Personalizacja motywu"
          title={`Motyw: ${activePalette.label} (${theme.isDark ? "ciemny" : "jasny"})`}
          className="gap-2"
        >
          <span
            aria-hidden="true"
            className="size-3 rounded-full border border-border/80"
            style={{ backgroundColor: activePalette.swatch }}
          />
          {theme.isDark ? <Moon className="size-4" /> : <Sun className="size-4" />}
          <span className="hidden md:inline">Motyw</span>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel>Tryb wyświetlania</DropdownMenuLabel>
        <DropdownMenuItem
          onSelect={() => handleModeChange(false)}
          className="justify-between"
        >
          <span className="flex items-center gap-2">
            <Sun className="size-4" />
            <span>Jasny</span>
          </span>
          {!theme.isDark && <Check className="size-4 text-primary" />}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => handleModeChange(true)}
          className="justify-between"
        >
          <span className="flex items-center gap-2">
            <Moon className="size-4" />
            <span>Ciemny</span>
          </span>
          {theme.isDark && <Check className="size-4 text-primary" />}
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuLabel>Motyw kolorystyczny</DropdownMenuLabel>
        {THEME_PALETTES.map((option) => (
          <DropdownMenuItem
            key={option.id}
            onSelect={() => handlePaletteChange(option.id)}
            className="justify-between"
          >
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-3 rounded-full border border-border"
                style={{ backgroundColor: option.swatch }}
              />
              <span>{option.label}</span>
            </span>
            {theme.palette === option.id && <Check className="size-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
