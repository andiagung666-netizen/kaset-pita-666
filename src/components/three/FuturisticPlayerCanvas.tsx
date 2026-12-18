"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import type { Group } from "three";

function supportsWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

function DeckReel({
  position,
  reducedMotion,
}: {
  position: [number, number, number];
  reducedMotion: boolean;
}) {
  const ref = useRef<Group>(null);
  useFrame((_, delta) => {
    if (!reducedMotion && ref.current) {
      ref.current.rotation.z -= delta * 1.8;
    }
  });

  return (
    <group ref={ref} position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.32, 0.32, 0.06, 24]} />
        <meshStandardMaterial color="#f5f0e7" roughness={0.35} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.2, 0.02, 12, 24]} />
        <meshStandardMaterial
          color="#ff2a3b"
          emissive="#ff2a3b"
          emissiveIntensity={1.6}
        />
      </mesh>
    </group>
  );
}

function FuturisticDeck({ reducedMotion }: { reducedMotion: boolean }) {
  const deckRef = useRef<Group>(null);

  useFrame((state) => {
    if (!reducedMotion && deckRef.current) {
      deckRef.current.rotation.y =
        -0.25 + Math.sin(state.clock.elapsedTime * 0.4) * 0.12;
    }
  });

  return (
    <group ref={deckRef} rotation={[0.18, -0.25, 0]}>
      {/* Brushed dark chassis */}
      <RoundedBox args={[3.8, 2.2, 0.9]} radius={0.06} smoothness={4}>
        <meshStandardMaterial
          color="#161216"
          roughness={0.35}
          metalness={0.7}
        />
      </RoundedBox>
      {/* Glowing burgundy/neon deck door */}
      <RoundedBox
        args={[2.2, 1.35, 0.08]}
        radius={0.03}
        position={[-0.45, 0.1, 0.46]}
      >
        <meshPhysicalMaterial
          color="#110d10"
          roughness={0.12}
          transmission={0.45}
          transparent
          opacity={0.9}
        />
      </RoundedBox>
      {/* Spinning reels inside deck */}
      <DeckReel position={[-0.9, 0.12, 0.43]} reducedMotion={reducedMotion} />
      <DeckReel position={[0.0, 0.12, 0.43]} reducedMotion={reducedMotion} />

      {/* VU meter neon strip */}
      <mesh position={[1.15, 0.42, 0.46]}>
        <boxGeometry args={[0.72, 0.22, 0.02]} />
        <meshStandardMaterial
          color="#a71920"
          emissive="#ff2a3b"
          emissiveIntensity={1.4}
        />
      </mesh>

      {/* Transport tactile buttons */}
      {[-0.9, -0.55, -0.2, 0.15].map((x, idx) => (
        <mesh key={idx} position={[x, -0.82, 0.47]}>
          <boxGeometry args={[0.26, 0.18, 0.08]} />
          <meshStandardMaterial
            color={idx === 1 ? "#a71920" : "#d8c8b5"}
            metalness={0.5}
            roughness={0.3}
          />
        </mesh>
      ))}
    </group>
  );
}

function PlayerFallback() {
  return (
    <div className="flex h-full min-h-[280px] w-full flex-col items-center justify-center border border-secondary bg-surface p-6 text-center">
      <div className="w-64 border border-primary/60 bg-[#141115] p-4 shadow-[0_0_24px_rgba(167,25,32,0.3)]">
        <div className="flex items-center justify-between border-b border-secondary pb-2">
          <span className="font-mono text-[10px] text-ivory">DECK-01</span>
          <span className="font-mono text-[10px] text-neon">PLAYING</span>
        </div>
        <div className="my-4 flex items-center justify-center gap-6">
          <div className="h-10 w-10 rounded-full border-2 border-neon/80" />
          <div className="h-10 w-10 rounded-full border-2 border-neon/80" />
        </div>
        <div className="h-1 w-full bg-primary" />
      </div>
    </div>
  );
}

export function FuturisticPlayerCanvas() {
  const [webglReady] = useState<boolean>(() => supportsWebGL());
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  if (!webglReady) {
    return <PlayerFallback />;
  }

  return (
    <div
      className="relative h-[300px] w-full sm:h-[340px]"
      aria-label="Futuristic Cassette Player 3D Deck"
    >
      {webglReady === null ? (
        <PlayerFallback />
      ) : (
        <Suspense fallback={<PlayerFallback />}>
          <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [0, 0.2, 4.6], fov: 38 }}
            gl={{ antialias: true, alpha: true }}
          >
            <ambientLight intensity={0.6} />
            <directionalLight
              position={[3, 4, 5]}
              intensity={1.3}
              color="#f5f0e7"
            />
            <pointLight
              position={[-3, 0, 3]}
              intensity={2.2}
              color="#ff2a3b"
            />
            <FuturisticDeck reducedMotion={reducedMotion} />
          </Canvas>
        </Suspense>
      )}
    </div>
  );
}
