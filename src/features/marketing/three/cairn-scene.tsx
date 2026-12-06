"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { Color, MathUtils, type Group } from "three";

type StoneDef = {
  y: number;
  scale: [number, number, number];
  rot: number;
  tint: string;
  x: number;
};

function useStones(accent: string): StoneDef[] {
  return useMemo(
    () => [
      { y: -1.25, scale: [1.55, 0.44, 1.2], rot: 0.2, tint: "#2a2f3d", x: 0 },
      { y: -0.55, scale: [1.22, 0.38, 1.0], rot: -0.35, tint: "#3a3f63", x: 0.06 },
      { y: 0.05, scale: [0.95, 0.33, 0.8], rot: 0.5, tint: "#4b4f9a", x: -0.05 },
      { y: 0.56, scale: [0.7, 0.28, 0.6], rot: -0.15, tint: "#6063d6", x: 0.04 },
      { y: 0.98, scale: [0.45, 0.22, 0.4], rot: 0.3, tint: accent, x: 0 },
    ],
    [accent],
  );
}

function Stone({
  def,
  index,
  progress,
}: {
  def: StoneDef;
  index: number;
  progress: RefObject<number>;
}) {
  const ref = useRef<Group>(null);
  const base = useMemo(() => new Color(def.tint), [def.tint]);
  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const p = progress.current ?? 0;
    // Au défilement, les pierres s'écartent légèrement : on « ouvre » le cairn pour montrer ses couches.
    const spread = p * index * 0.32;
    g.position.y = MathUtils.lerp(
      g.position.y,
      def.y + spread + Math.sin(t * 0.8 + index) * 0.025,
      0.08,
    );
    g.rotation.y = def.rot + t * 0.06 * (index % 2 ? -1 : 1) + p * (index - 2) * 0.4;
  });
  return (
    <group ref={ref} position={[def.x, def.y, 0]}>
      <mesh scale={def.scale} castShadow>
        <sphereGeometry args={[1, 64, 48]} />
        <meshPhysicalMaterial
          color={base}
          transmission={0.92}
          thickness={1.4}
          roughness={0.14}
          ior={1.42}
          clearcoat={1}
          clearcoatRoughness={0.08}
          attenuationColor={base}
          attenuationDistance={1.6}
          envMapIntensity={1.4}
        />
      </mesh>
    </group>
  );
}

function Rig({ children }: { children: React.ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    g.rotation.y = MathUtils.lerp(g.rotation.y, state.pointer.x * 0.35, 0.05);
    g.rotation.x = MathUtils.lerp(g.rotation.x, -state.pointer.y * 0.12, 0.05);
  });
  return <group ref={ref}>{children}</group>;
}

export default function CairnScene({
  progress,
  onReady,
  accent = "#7b7bff",
}: {
  progress: RefObject<number>;
  onReady: () => void;
  accent?: string;
}) {
  const stones = useStones(accent);
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(Boolean(e?.isIntersecting)), {
      rootMargin: "100px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className="absolute inset-0">
      <Canvas
        frameloop={visible ? "always" : "never"}
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        camera={{ position: [0, 0.2, 5.4], fov: 38 }}
        onCreated={() => onReady()}
      >
        <ambientLight intensity={0.4} />
        <directionalLight position={[3, 5, 4]} intensity={1.6} />
        <Rig>
          {stones.map((s, i) => (
            <Stone key={i} def={s} index={i} progress={progress} />
          ))}
        </Rig>
        <Environment resolution={256}>
          <Lightformer
            form="rect"
            intensity={3}
            position={[0, 4, -2]}
            scale={[10, 2, 1]}
            color="#ffffff"
          />
          <Lightformer
            form="rect"
            intensity={2.4}
            position={[-4, 1, 2]}
            scale={[2, 6, 1]}
            color={accent}
          />
          <Lightformer
            form="ring"
            intensity={1.6}
            position={[4, -1, 3]}
            scale={3}
            color="#b9c2ff"
          />
        </Environment>
      </Canvas>
    </div>
  );
}
