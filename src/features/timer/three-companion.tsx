"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Float, OrbitControls, Sphere, MeshDistortMaterial } from "@react-three/drei";
import { useRef } from "react";
import * as THREE from "three";

interface CompanionMeshProps {
  status: "idle" | "running" | "deep_focus" | "paused" | "break" | "completed";
}

function CompanionMesh({ status }: CompanionMeshProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = state.clock.getElapsedTime() * 0.4;
      meshRef.current.rotation.x = state.clock.getElapsedTime() * 0.2;
    }
  });

  // Pick color and distortion based on state
  const getStyle = () => {
    switch (status) {
      case "deep_focus":
        return { color: "#7c3aed", speed: 4, distort: 0.6 }; // Purple deep focus
      case "break":
        return { color: "#10b981", speed: 1.5, distort: 0.2 }; // Green break
      case "paused":
        return { color: "#f59e0b", speed: 0.5, distort: 0.1 }; // Orange paused
      case "completed":
        return { color: "#06b6d4", speed: 6, distort: 0.8 }; // Cyan celebrated
      case "running":
      default:
        return { color: "#3b82f6", speed: 2.5, distort: 0.4 }; // Blue normal running
    }
  };

  const style = getStyle();

  return (
    <Float speed={2} rotationIntensity={1} floatIntensity={2}>
      <Sphere ref={meshRef} args={[1, 64, 64]}>
        <MeshDistortMaterial
          color={style.color}
          attach="material"
          distort={style.distort}
          speed={style.speed}
          roughness={0.2}
          metalness={0.8}
        />
      </Sphere>
    </Float>
  );
}

export default function ThreeCompanion({ status }: { status: CompanionMeshProps["status"] }) {
  return (
    <div className="w-full aspect-[4/3] relative rounded-2xl overflow-hidden bg-black/60 border border-white/10 shadow-inner">
      <Canvas camera={{ position: [0, 0, 3], fov: 45 }}>
        <ambientLight intensity={1.5} />
        <pointLight position={[10, 10, 10]} intensity={2.5} />
        <directionalLight position={[-5, 5, 5]} intensity={1.5} />
        <CompanionMesh status={status} />
        <OrbitControls enableZoom={false} autoRotate={status === "completed"} autoRotateSpeed={6} />
      </Canvas>
    </div>
  );
}
