import { definePreview } from "@storybook/nextjs-vite";
import addonA11y from "@storybook/addon-a11y";
import addonDocs from "@storybook/addon-docs";
import { useEffect } from "react";
import { monaSans, mono } from "../src/design-system/fonts";
import { Providers } from "../src/design-system/providers";
import "../src/app/globals.css";

export default definePreview({
  addons: [addonA11y(), addonDocs()],
  globalTypes: {
    theme: {
      description: "Thème",
      toolbar: {
        title: "Thème",
        icon: "contrast",
        items: [
          { value: "dark", title: "Sombre" },
          { value: "light", title: "Clair" },
        ],
        dynamicTitle: true,
      },
    },
    motion: {
      description: "Mouvement",
      toolbar: {
        title: "Mouvement",
        icon: "play",
        items: [
          { value: "auto", title: "Animations" },
          { value: "reduced", title: "Mouvement réduit" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: "dark", motion: "auto" },
  decorators: [
    (Story, context) => {
      const theme = context.globals.theme as "dark" | "light";
      const motion = context.globals.motion as "auto" | "reduced";
      useEffect(() => {
        const root = document.documentElement;
        root.dataset.theme = theme;
        root.dataset.motion = motion;
        root.classList.add(monaSans.variable, mono.variable);
      }, [theme, motion]);
      return (
        <Providers key={motion} motion={motion} sound={false} locale="fr">
          <div
            style={{
              padding: 32,
              background: "var(--bg)",
              color: "var(--fg)",
              fontFamily: "var(--font-sans)",
              minHeight: "100%",
            }}
          >
            <Story />
          </div>
        </Providers>
      );
    },
  ],
  parameters: {
    layout: "fullscreen",
    a11y: { test: "error" },
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
  },
});
