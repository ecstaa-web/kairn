"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/design-system/components/button";
import { useT } from "@/i18n/client";

type Theme = "dark" | "light";

function subscribe(onChange: () => void) {
  const obs = new MutationObserver(onChange);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => obs.disconnect();
}
const read = (): Theme => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

/**
 * Bascule sombre/clair, mémorisée en cookie pour un rendu serveur sans flash. Sans choix enregistré,
 * le thème suit le système (script du layout) ; le bouton lit donc l'état réel du document.
 */
/** Thème réellement affiché (cookie, système ou bascule), synchronisé entre composants. */
export function useTheme(initial: Theme = "dark"): Theme {
  return useSyncExternalStore(subscribe, read, () => initial);
}

export function ThemeToggle({
  initial = "dark",
  className,
}: {
  initial?: Theme;
  className?: string;
}) {
  const theme = useTheme(initial);
  const t = useT();
  const next = theme === "dark" ? "light" : "dark";
  const toggle = () => {
    const apply = () => {
      document.documentElement.dataset.theme = next;
      document.cookie = `kairn_theme=${next}; path=/; max-age=31536000; samesite=lax`;
    };
    const reduced =
      document.documentElement.dataset.motion === "reduced" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && "startViewTransition" in document) document.startViewTransition(apply);
    else apply();
  };
  return (
    <Button
      variant="ghost"
      size="icon"
      className={className}
      onClick={toggle}
      aria-label={theme === "dark" ? t.common.themeToLight : t.common.themeToDark}
    >
      {theme === "dark" ? <Sun /> : <Moon />}
    </Button>
  );
}
