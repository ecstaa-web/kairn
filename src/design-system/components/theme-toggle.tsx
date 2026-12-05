"use client";

import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/design-system/components/button";

/** Bascule sombre/clair, mémorisée en cookie pour un rendu serveur sans flash. */
export function ThemeToggle({ initial }: { initial: "dark" | "light" }) {
  const [theme, setTheme] = useState(initial);
  const next = theme === "dark" ? "light" : "dark";
  const toggle = () => {
    const apply = () => {
      document.documentElement.dataset.theme = next;
      document.cookie = `kairn_theme=${next}; path=/; max-age=31536000; samesite=lax`;
      setTheme(next);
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
      onClick={toggle}
      aria-label={theme === "dark" ? "Passer au thème clair" : "Passer au thème sombre"}
    >
      {theme === "dark" ? <Sun /> : <Moon />}
    </Button>
  );
}
