"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, OrbitControls, RoundedBox } from "@react-three/drei";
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

function CassetteReel({
  position,
  reducedMotion,
}: {
  position: [number, number, number];
  reducedMotion: boolean;
}) {
  const reelRef = useRef<Group>(null);

  useFrame((_, delta) => {
    if (!reducedMotion && reelRef.current) {
      reelRef.current.rotation.z -= delta * 1.4;
    }
  });

  return (
    <group ref={reelRef} position={position}>
      {/* Outer tape spool */}
      <mesh>
        <cylinderGeometry args={[0.36, 0.36, 0.08, 32]} />
        <meshStandardMaterial color="#1a1518" roughness={0.5} metalness={0.3} />
      </mesh>
      {/* Inner white/ivory hub */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.1, 24]} />
        <meshStandardMaterial color="#f5f0e7" roughness={0.4} metalness={0.1} />
      </mesh>
      {/* Neon-red core ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.12, 0.018, 12, 24]} />
        <meshStandardMaterial
          color="#ff2a3b"
          emissive="#ff2a3b"
          emissiveIntensity={1.6}
        />
      </mesh>
      {/* Reel spokes */}
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          rotation={[0, 0, (i * Math.PI * 2) / 3]}
          position={[0, 0, 0.052]}
        >
          <boxGeometry args={[0.035, 0.28, 0.01]} />
          <meshStandardMaterial color="#202020" />
        </mesh>
      ))}
    </group>
  );
}

function CassetteModel({ reducedMotion }: { reducedMotion: boolean }) {
  const groupRef = useRef<Group>(null);

  useFrame((state) => {
    if (!reducedMotion && groupRef.current) {
      groupRef.current.rotation.y =
        Math.sin(state.clock.elapsedTime * 0.45) * 0.22;
      groupRef.current.rotation.x =
        Math.cos(state.clock.elapsedTime * 0.35) * 0.08;
    }
  });

  return (
    <Float
      speed={reducedMotion ? 0 : 1.8}
      rotationIntensity={reducedMotion ? 0 : 0.15}
      floatIntensity={reducedMotion ? 0 : 0.35}
    >
      <group ref={groupRef} rotation={[0.12, -0.25, 0.04]} scale={1.15}>
        {/* Main dark metallic cassette shell */}
        <RoundedBox args={[3.2, 2.02, 0.36]} radius={0.05} smoothness={4}>
          <meshStandardMaterial
            color="#181418"
            roughness={0.32}
            metalness={0.68}
          />
        </RoundedBox>

        {/* Burgundy label plate */}
        <RoundedBox
          args={[2.86, 1.15, 0.03]}
          radius={0.02}
          position={[0, 0.22, 0.18]}
        >
          <meshStandardMaterial
            color="#a71920"
            roughness={0.35}
            metalness={0.25}
          />
        </RoundedBox>

        {/* Ivory top stripe on label */}
        <mesh position={[0, 0.65, 0.198]}>
          <boxGeometry args={[2.76, 0.16, 0.008]} />
          <meshStandardMaterial color="#f5f0e7" roughness={0.5} />
        </mesh>

        {/* Translucent smoked window */}
        <mesh position={[0, 0.12, 0.195]}>
          <boxGeometry args={[1.95, 0.62, 0.04]} />
          <meshPhysicalMaterial
            color="#0b0a0c"
            roughness={0.15}
            metalness={0.1}
            transmission={0.55}
            transparent
            opacity={0.85}
          />
        </mesh>

        {/* Animated spinning reels */}
        <CassetteReel position={[-0.56, 0.12, 0.12]} reducedMotion={reducedMotion} />
        <CassetteReel position={[0.56, 0.12, 0.12]} reducedMotion={reducedMotion} />

        {/* Bottom trapezoidal tape head bridge */}
        <mesh position={[0, -0.78, 0.02]}>
          <boxGeometry args={[2.1, 0.42, 0.4]} />
          <meshStandardMaterial
            color="#241e23"
            roughness={0.4}
            metalness={0.55}
          />
        </mesh>

        {/* Neon-red accent strip along bottom edge */}
        <mesh position={[0, -0.99, 0.18]}>
          <boxGeometry args={[2.6, 0.025, 0.02]} />
          <meshStandardMaterial
            color="#ff2a3b"
            emissive="#ff2a3b"
            emissiveIntensity={1.8}
          />
        </mesh>

        {/* 4 corner metallic screws */}
        {[
          [-1.44, 0.86],
          [1.44, 0.86],
          [-1.44, -0.86],
          [1.44, -0.86],
        ].map(([x, y], idx) => (
          <mesh
            key={idx}
            position={[x, y, 0.185]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[0.04, 0.04, 0.015, 16]} />
            <meshStandardMaterial
              color="#d8c8b5"
              metalness={0.85}
              roughness={0.2}
            />
          </mesh>
        ))}
      </group>
    </Float>
  );
}

function CassetteFallback() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center border border-secondary bg-surface p-6 text-center">
      <div className="relative flex h-44 w-72 flex-col justify-between border-2 border-primary bg-[#181418] p-4 shadow-[0_0_32px_rgba(167,25,32,0.35)]">
        <div className="flex items-center justify-between border-b border-primary/40 pb-2">
          <span className="font-mono text-[10px] tracking-[0.2em] text-ivory">
            KP-666 // TYPE II
          </span>
          <span className="h-2 w-2 rounded-full bg-neon" />
        </div>
        <div className="flex items-center justify-around bg-background/80 py-4">
          <div className="h-10 w-10 rounded-full border-2 border-ivory/70 bg-primary/30" />
          <div className="h-6 w-14 border border-secondary bg-black/60" />
          <div className="h-10 w-10 rounded-full border-2 border-ivory/70 bg-primary/30" />
        </div>
        <div className="h-1.5 w-full bg-primary" />
      </div>
      <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
        Kaset Pita 666 • Analog 3D Preview
      </p>
    </div>
  );
}

export function RetroCassetteCanvas() {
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
    return <CassetteFallback />;
  }

  return (
    <div
      className="relative h-[320px] w-full sm:h-[380px] lg:h-[430px]"
      aria-label="Interactive 3D Retro-Futuristic Cassette Tape"
    >
      {webglReady === null ? (
        <CassetteFallback />
      ) : (
        <Suspense fallback={<CassetteFallback />}>
          <Canvas
            dpr={[1, 1.75]}
            camera={{ position: [0, 0.25, 4.6], fov: 40 }}
            gl={{ antialias: true, alpha: true }}
          >
            <ambientLight intensity={0.65} />
            <directionalLight
              position={[4, 5, 5]}
              intensity={1.4}
              color="#f5f0e7"
            />
            <pointLight
              position={[-3.5, -1.5, 2.5]}
              intensity={2.4}
              color="#ff2a3b"
            />
            <pointLight
              position={[3.5, 2, -2]}
              intensity={1.8}
              color="#a71920"
            />
            <CassetteModel reducedMotion={reducedMotion} />
            <OrbitControls
              enableZoom={false}
              enablePan={false}
              autoRotate={!reducedMotion}
              autoRotateSpeed={0.8}
              minPolarAngle={Math.PI / 3}
              maxPolarAngle={(Math.PI * 2) / 3}
            />
          </Canvas>
        </Suspense>
      )}
    </div>
  );
}
