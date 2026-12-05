"use client";

/**
 * Sons d'interface synthétisés (Web Audio) : aucun fichier tiers.
 * Désactivés par défaut, volume faible (0,15), jamais joués sans action de l'utilisateur.
 */
export type SoundName = "confirm" | "milestone" | "score";

const NOTES: Record<SoundName, { freq: number; at: number; dur: number }[]> = {
  confirm: [
    { freq: 880, at: 0, dur: 0.09 },
    { freq: 1320, at: 0.06, dur: 0.12 },
  ],
  milestone: [
    { freq: 660, at: 0, dur: 0.14 },
    { freq: 880, at: 0.1, dur: 0.14 },
    { freq: 1320, at: 0.2, dur: 0.24 },
  ],
  score: [{ freq: 1046, at: 0, dur: 0.18 }],
};

let ctx: AudioContext | undefined;

export function playSound(name: SoundName, enabled: boolean, volume = 0.15): void {
  if (!enabled || typeof window === "undefined") return;
  try {
    ctx ??= new AudioContext();
    const now = ctx.currentTime;
    for (const n of NOTES[name]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = n.freq;
      gain.gain.setValueAtTime(0, now + n.at);
      gain.gain.linearRampToValueAtTime(volume, now + n.at + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + n.at + n.dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + n.at);
      osc.stop(now + n.at + n.dur + 0.02);
    }
  } catch {
    // L'audio est un bonus : son absence ne doit jamais casser l'interface.
  }
}
