"use client";

import { useEffect, useRef, useState, type ComponentType, type RefObject } from "react";
import { cn } from "@/lib/cn";
import { useMotionPreference } from "@/design-system/motion/preference";
import { CairnStatic } from "@/features/marketing/three/cairn-static";

type SceneProps = { progress: RefObject<number>; onReady: () => void };

function canRun3D(): boolean {
  try {
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    if (nav.connection?.saveData) return false;
    if ((nav.deviceMemory ?? 8) < 4 || (nav.hardwareConcurrency ?? 8) < 4) return false;
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") ?? c.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return false;
    // Rendu logiciel (pas de GPU) : la scène saturerait le processeur. On garde l'image statique.
    if (gl.getContextAttributes()?.failIfMajorPerformanceCaveat === false) {
      const strict = document
        .createElement("canvas")
        .getContext("webgl", { failIfMajorPerformanceCaveat: true });
      if (!strict) return false;
    }
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    return !/swiftshader|llvmpipe|software|basic render/i.test(renderer);
  } catch {
    return false;
  }
}

/**
 * Scène du cairn : l'image statique est rendue d'emblée (LCP intact) ; la 3D n'est importée qu'après
 * le premier rendu, pendant un temps mort du navigateur, et seulement si l'appareil le permet.
 */
export function CairnStage({
  progress,
  className,
}: {
  progress: RefObject<number>;
  className?: string;
}) {
  const { reduced } = useMotionPreference();
  const [Scene, setScene] = useState<ComponentType<SceneProps> | null>(null);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    if (reduced || loaded.current || !canRun3D()) return;
    loaded.current = true;
    const load = () => import("./cairn-scene").then((m) => setScene(() => m.default));
    const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 600));
    const id = ric(load, { timeout: 2500 });
    return () => window.cancelIdleCallback?.(id as number);
  }, [reduced]);

  return (
    <div className={cn("relative aspect-square", className)}>
      <CairnStatic
        className={cn(
          "absolute inset-0 size-full transition-opacity duration-700",
          ready && !reduced ? "opacity-0" : "opacity-100",
        )}
      />
      {Scene && !reduced ? (
        <div
          className={cn(
            "absolute inset-0 transition-opacity duration-1000",
            ready ? "opacity-100" : "opacity-0",
          )}
          aria-hidden
        >
          <Scene progress={progress} onReady={() => setReady(true)} />
        </div>
      ) : null}
    </div>
  );
}
