"use client";

import React, { useEffect, useRef, useState, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, PresentationControls, Float, Stars, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { theme } from "@/lib/theme";
import { VerdictState } from "@/lib/finance";

interface ThreeCanvasVisualProps {
  verdict: VerdictState;
  price: number;
  hoursRequired: number;
  hoursWorked: number;
  prefersReducedMotion: boolean;
  isDragging?: boolean;
}

interface HourglassProps {
  verdict: VerdictState;
  hoursRequired: number;
  hoursWorked: number;
  prefersReducedMotion: boolean;
}

function Hourglass({ verdict, hoursRequired, hoursWorked, prefersReducedMotion }: HourglassProps) {
  const bottomSandRef = useRef<THREE.Mesh>(null);
  const topSandRef = useRef<THREE.Mesh>(null);
  const streamRef = useRef<THREE.Mesh>(null);

  const bottomMaterialRef = useRef<THREE.MeshStandardMaterial>(null);
  const topMaterialRef = useRef<THREE.MeshStandardMaterial>(null);
  const streamMaterialRef = useRef<THREE.MeshStandardMaterial>(null);

  const groupRef = useRef<THREE.Group>(null);

  // Sparkles burst state on positive change
  const [sparkleActive, setSparkleActive] = useState(false);
  const [sparkleKey, setSparkleKey] = useState(0);
  const prevHoursRequired = useRef(hoursRequired);

  // Trigger sparkle burst when required hours decrease (positive change)
  useEffect(() => {
    if (hoursRequired < prevHoursRequired.current) {
      if (!prefersReducedMotion) {
        setSparkleKey((prev) => prev + 1);
        setSparkleActive(true);
      }
    }
    prevHoursRequired.current = hoursRequired;
  }, [hoursRequired, prefersReducedMotion]);

  // Auto-decay sparkles after 1.5 seconds
  useEffect(() => {
    if (sparkleActive) {
      const timer = setTimeout(() => {
        setSparkleActive(false);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [sparkleActive]);

  const targetColor = useRef(new THREE.Color());
  useEffect(() => {
    targetColor.current.setStyle(verdict.color);
  }, [verdict.color]);

  // Metaphor: fill ratio = hours worked per week / hours required to purchase
  // Capped between 0.0 and 1.0
  const targetFill = hoursRequired <= 0 ? 1.0 : Math.min(1.0, hoursWorked / hoursRequired);
  const targetFillRef = useRef(targetFill);
  useEffect(() => {
    targetFillRef.current = targetFill;
  }, [targetFill]);

  const currentFill = useRef(0.0);

  useFrame((state) => {
    const time = state.clock.getElapsedTime();

    // 1. Slow rotation and float unless reduced motion is active
    if (groupRef.current && !prefersReducedMotion) {
      groupRef.current.rotation.y = time * 0.15;
      groupRef.current.position.y = Math.sin(time * 1.5) * 0.05;
    } else if (groupRef.current && prefersReducedMotion) {
      groupRef.current.rotation.y = 0.3; // Static default rotation
      groupRef.current.position.y = 0;
    }

    // 2. Lerp fill level frame-rate independently
    currentFill.current = THREE.MathUtils.lerp(currentFill.current, targetFillRef.current, 0.05);
    const fill = currentFill.current;

    // Scale and position the bottom sand mound (growing cone)
    // Base anchored at y = -1.0. Height of cone is 1.0.
    if (bottomSandRef.current) {
      const scaleY = fill;
      // Mound radius grows slightly with height to look realistic
      const scaleXZ = 0.2 + 0.8 * fill;
      bottomSandRef.current.scale.set(scaleXZ, scaleY, scaleXZ);
      bottomSandRef.current.position.y = -1.0 + scaleY * 0.5;
    }

    // Scale and position the top sand mound (depleting inverted cone)
    // Top base anchored at y = 1.0. Height of cone is 1.0.
    if (topSandRef.current) {
      const remaining = 1.0 - fill;
      const scaleY = remaining;
      const scaleXZ = 0.2 + 0.8 * remaining;
      topSandRef.current.scale.set(scaleXZ, scaleY, scaleXZ);
      topSandRef.current.position.y = 1.0 - scaleY * 0.5;
    }

    // Central falling sand stream
    // Active when target is not yet fully reached or sand is actively flowing
    if (streamRef.current) {
      const isFlowing =
        Math.abs(currentFill.current - targetFillRef.current) > 0.005 &&
        currentFill.current < 0.99 &&
        targetFillRef.current > 0;
      streamRef.current.visible = isFlowing;
      if (isFlowing) {
        // Pulse stream radius slightly to simulate flowing grains
        streamRef.current.scale.x = 0.85 + Math.sin(time * 25) * 0.15;
        streamRef.current.scale.z = 0.85 + Math.sin(time * 25) * 0.15;
      }
    }

    // 3. Lerp materials glow color to shift red -> amber -> green smoothly
    const targetC = targetColor.current;
    if (bottomMaterialRef.current) {
      bottomMaterialRef.current.color.lerp(targetC, 0.05);
      bottomMaterialRef.current.emissive.lerp(targetC, 0.05);
    }
    if (topMaterialRef.current) {
      topMaterialRef.current.color.lerp(targetC, 0.05);
      topMaterialRef.current.emissive.lerp(targetC, 0.05);
    }
    if (streamMaterialRef.current) {
      streamMaterialRef.current.color.lerp(targetC, 0.05);
      streamMaterialRef.current.emissive.lerp(targetC, 0.05);
    }
  });

  // Smooth curved double-funnel profile for the lathe geometry (glass vessel)
  const glassPoints = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      const y = (t - 0.5) * 2.0; // Y goes from -1.0 to 1.0
      const normY = y / 1.0;
      // Neck radius = 0.12 (narrow), Base/Top radius = 0.70 (wide)
      const x = 0.12 + 0.58 * normY * normY;
      pts.push(new THREE.Vector2(x, y));
    }
    return pts;
  }, []);

  // Determine sparkles color based on verdict
  const sparkleColor = useMemo(() => {
    return verdict.color;
  }, [verdict.color]);

  return (
    <group ref={groupRef}>
      {/* Dynamic Sparkle Burst */}
      {sparkleActive && !prefersReducedMotion && (
        <Sparkles
          key={sparkleKey}
          count={60}
          scale={2.0}
          size={5}
          speed={3.5}
          noise={1.5}
          color={sparkleColor}
        />
      )}

      {/* Glass Vessel Outer Shell */}
      <mesh castShadow receiveShadow>
        <latheGeometry args={[glassPoints, 32]} />
        <meshPhysicalMaterial
          color="#ffffff"
          transmission={0.9}
          roughness={0.08}
          thickness={1.6}
          transparent
          opacity={0.25}
          clearcoat={1.0}
          clearcoatRoughness={0.08}
          metalness={0.0}
        />
      </mesh>

      {/* Bottom Sand (Cone pointing up) */}
      <mesh ref={bottomSandRef} castShadow>
        <coneGeometry args={[0.65, 1.0, 32]} />
        <meshStandardMaterial
          ref={bottomMaterialRef}
          roughness={0.9}
          metalness={0.1}
          emissiveIntensity={1.4}
        />
      </mesh>

      {/* Top Sand (Inverted Cone pointing down) */}
      <mesh ref={topSandRef} rotation={[Math.PI, 0, 0]} castShadow>
        <coneGeometry args={[0.65, 1.0, 32]} />
        <meshStandardMaterial
          ref={topMaterialRef}
          roughness={0.9}
          metalness={0.1}
          emissiveIntensity={1.4}
        />
      </mesh>

      {/* Thin falling sand stream in the center */}
      <mesh ref={streamRef}>
        <cylinderGeometry args={[0.015, 0.015, 2.0, 12]} />
        <meshStandardMaterial
          ref={streamMaterialRef}
          roughness={0.9}
          metalness={0.1}
          emissiveIntensity={1.4}
        />
      </mesh>

      {/* Hourglass Cap & Pillars Frame Structure */}
      {/* Top Cap Plate */}
      <mesh position={[0, 1.05, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.75, 0.75, 0.1, 32]} />
        <meshStandardMaterial roughness={0.15} metalness={0.9} color="#1b1c22" />
      </mesh>

      {/* Bottom Cap Plate */}
      <mesh position={[0, -1.05, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.75, 0.75, 0.1, 32]} />
        <meshStandardMaterial roughness={0.15} metalness={0.9} color="#1b1c22" />
      </mesh>

      {/* Support Pillars (Placed symmetrically at 120-degree separations) */}
      {/* Pillar 1: angle 0 deg */}
      <mesh position={[0.62, 0, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 2.1, 16]} />
        <meshStandardMaterial roughness={0.15} metalness={0.9} color="#1b1c22" />
      </mesh>
      {/* Pillar 2: angle 120 deg (cos = -0.5, sin = 0.866) */}
      <mesh position={[-0.31, 0, 0.537]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 2.1, 16]} />
        <meshStandardMaterial roughness={0.15} metalness={0.9} color="#1b1c22" />
      </mesh>
      {/* Pillar 3: angle 240 deg (cos = -0.5, sin = -0.866) */}
      <mesh position={[-0.31, 0, -0.537]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 2.1, 16]} />
        <meshStandardMaterial roughness={0.15} metalness={0.9} color="#1b1c22" />
      </mesh>
    </group>
  );
}

export function ThreeCanvasVisual({
  verdict,
  price,
  hoursRequired,
  hoursWorked,
  prefersReducedMotion,
  isDragging = false,
}: ThreeCanvasVisualProps) {
  // Float parameters adjusted for reduced motion setting
  const floatSpeed = prefersReducedMotion ? 0 : 1.5;
  const rotationIntensity = prefersReducedMotion ? 0 : 0.4;
  const floatIntensity = prefersReducedMotion ? 0 : 0.6;

  return (
    <Canvas
      camera={{ position: [0, 0, 4.2], fov: 45 }}
      shadows
      gl={{ antialias: true }}
      frameloop={isDragging ? "never" : "always"}
    >
      <ambientLight intensity={0.25} />
      <pointLight position={[5, 8, 5]} intensity={1.5} castShadow />
      <pointLight position={[-5, -8, -5]} intensity={0.4} />
      <directionalLight position={[0, 4, -2]} intensity={0.6} />

      {/* Floating ground projection shadow */}
      <mesh position={[0, -1.6, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[6, 6]} />
        <shadowMaterial opacity={0.35} />
      </mesh>

      <PresentationControls
        global
        config={{ mass: 2, tension: 500 }}
        snap={{ mass: 4, tension: 1500 }}
        rotation={[0, 0.2, 0]}
        polar={[-Math.PI / 4, Math.PI / 4]}
        azimuth={[-Math.PI / 1.5, Math.PI / 1.5]}
      >
        <Float
          speed={floatSpeed}
          rotationIntensity={rotationIntensity}
          floatIntensity={floatIntensity}
        >
          <Hourglass
            verdict={verdict}
            hoursRequired={hoursRequired}
            hoursWorked={hoursWorked}
            prefersReducedMotion={prefersReducedMotion}
          />
        </Float>
      </PresentationControls>

      {/* Sparkly space background environment */}
      {!prefersReducedMotion && (
        <Stars radius={100} depth={50} count={180} factor={4} saturation={0.5} fade speed={0.8} />
      )}
      <OrbitControls enableZoom={false} enablePan={false} />
    </Canvas>
  );
}

export default ThreeCanvasVisual;
