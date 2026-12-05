"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { MotionConfig } from "motion/react";

type MotionPref = "auto" | "reduced";

type Ctx = {
  /** Vrai si le mouvement doit être réduit (système OU réglage utilisateur). */
  reduced: boolean;
  preference: MotionPref;
  setPreference: (p: MotionPref) => void;
  soundEnabled: boolean;
  setSoundEnabled: (v: boolean) => void;
};

const MotionPreferenceContext = createContext<Ctx | null>(null);

function writeCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}

export function MotionPreferenceProvider({
  initial,
  initialSound = false,
  children,
}: {
  initial: MotionPref;
  initialSound?: boolean;
  children: React.ReactNode;
}) {
  const [preference, setPref] = useState<MotionPref>(initial);
  const [systemReduced, setSystemReduced] = useState(false);
  const [soundEnabled, setSound] = useState(initialSound);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setSystemReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const setPreference = useCallback((p: MotionPref) => {
    setPref(p);
    writeCookie("kairn_motion", p);
    document.documentElement.dataset.motion = p;
  }, []);

  const setSoundEnabled = useCallback((v: boolean) => {
    setSound(v);
    writeCookie("kairn_sound", v ? "on" : "off");
  }, []);

  const reduced = preference === "reduced" || systemReduced;
  const value = useMemo(
    () => ({ reduced, preference, setPreference, soundEnabled, setSoundEnabled }),
    [reduced, preference, setPreference, soundEnabled, setSoundEnabled],
  );

  return (
    <MotionPreferenceContext.Provider value={value}>
      <MotionConfig reducedMotion={reduced ? "always" : "never"}>{children}</MotionConfig>
    </MotionPreferenceContext.Provider>
  );
}

export function useMotionPreference(): Ctx {
  const ctx = useContext(MotionPreferenceContext);
  if (!ctx) {
    return {
      reduced: false,
      preference: "auto",
      setPreference: () => undefined,
      soundEnabled: false,
      setSoundEnabled: () => undefined,
    };
  }
  return ctx;
}
