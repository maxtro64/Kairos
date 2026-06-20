import React, { useRef, useState, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { type CompanionState } from "../companion-types";
import { COMPANION_STATES } from "../companion-config";

interface CompanionCharacterProps {
  state: CompanionState;
  progress: number;
}

// Preload GLTF helper. If file doesn't exist, useGLTF will catch or error.
// We handle loading errors gracefully inside the component.
const MODEL_PATH = "/models/kairos-companion.glb";

export function CompanionCharacter({ state, progress }: CompanionCharacterProps) {
  const groupRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Mesh>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);
  const revisionBookRef = useRef<THREE.Group>(null);
  const challengePrismRef = useRef<THREE.Group>(null);
  const masteryRingRef = useRef<THREE.Mesh>(null);
  const config = COMPANION_STATES[state] || COMPANION_STATES.idle;

  // Track if GLTF loading failed to trigger geometric fallback
  const [useProcedural, setUseProcedural] = useState(true);

  // Attempt to load GLTF model asynchronously
  // In standard React 19, we wrap useGLTF inside an error boundary or check files
  useEffect(() => {
    // Check if the GLB file actually exists on the server before trying to fetch it
    fetch(MODEL_PATH, { method: "HEAD" })
      .then((res) => {
        if (res.ok) {
          setUseProcedural(false);
        } else {
          setUseProcedural(true);
        }
      })
      .catch(() => {
        setUseProcedural(true);
      });
  }, []);

  const elapsedRef = useRef(0);
  // Frame animation loop for procedural components
  useFrame((stateFrame) => {
    const t = stateFrame.clock.getElapsedTime();
    elapsedRef.current = t;
    
    if (groupRef.current) {
      // 1. Levitation / Floating animation
      const floatOffset = Math.sin(t * config.floatingSpeed) * config.floatingRange;
      groupRef.current.position.y = floatOffset;
      
      // 2. State-dependent rotation / breathing adjustments
      if (state === "sleeping") {
        // Sleep breathing is extremely slow, head tilts forward
        groupRef.current.rotation.x = 0.15;
        groupRef.current.rotation.z = Math.sin(t * 0.5) * 0.02;
      } else if (state === "confused") {
        // Confused head tilts sideways erratically
        groupRef.current.rotation.z = 0.18 + Math.sin(t * 3) * 0.05;
        groupRef.current.rotation.y = Math.cos(t * 2) * 0.1;
      } else if (state === "celebrating" || state === "mastery_unlocked") {
        // Spin and jump
        groupRef.current.rotation.y = t * 2.5;
        groupRef.current.position.y = floatOffset + Math.abs(Math.sin(t * 4) * 0.2);
      } else if (state === "thinking") {
        // Slow thinking tilt
        groupRef.current.rotation.y = Math.sin(t * 0.8) * 0.2;
        groupRef.current.rotation.x = 0.05 + Math.cos(t * 0.8) * 0.02;
      } else if (state === "studying" || state === "deep_focus") {
        // Steady concentrated breathing
        groupRef.current.rotation.y = Math.sin(t * 0.3) * 0.05;
        groupRef.current.rotation.x = 0.08; // slightly leaned forward
      } else {
        // Idle
        groupRef.current.rotation.y = Math.sin(t * 0.5) * 0.1;
        groupRef.current.rotation.x = 0;
        groupRef.current.rotation.z = 0;
      }
    }

    // Micro-eye blinking animation
    if (leftEyeRef.current && rightEyeRef.current) {
      const blink = Math.sin(t * 0.5) > 0.98 ? 0.1 : 1.0;
      leftEyeRef.current.scale.y = blink;
      rightEyeRef.current.scale.y = blink;
    }

    if (revisionBookRef.current) {
      revisionBookRef.current.rotation.y = t * 0.5;
    }

    if (challengePrismRef.current) {
      challengePrismRef.current.rotation.y = t * 1.5;
    }

    if (masteryRingRef.current) {
      masteryRingRef.current.rotation.x = t * 1.2;
      masteryRingRef.current.rotation.y = t * 0.8;
    }
  });

  if (!useProcedural) {
    // If GLB loaded successfully, render it
    return <GltfModel state={state} progress={progress} />;
  }

  // Procedural geometric robot model (looks highly premium with neon materials)
  return (
    <group ref={groupRef}>
      {/* 1. Levitation Ring Base */}
      <mesh position={[0, -0.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.45, 0.03, 8, 32]} />
        <meshStandardMaterial 
          color={config.color} 
          emissive={config.color} 
          emissiveIntensity={config.glowIntensity * 1.5}
          transparent
          opacity={0.6}
        />
      </mesh>

      {/* 2. Torso Body */}
      <mesh position={[0, -0.3, 0]}>
        <cylinderGeometry args={[0.3, 0.25, 0.7, 16]} />
        <meshStandardMaterial 
          color="#0f172a" 
          roughness={0.1} 
          metalness={0.9} 
        />
      </mesh>

      {/* 3. Glowing Power Core (Chest) */}
      <mesh position={[0, -0.3, 0.25]}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshStandardMaterial 
          color={config.color} 
          emissive={config.color} 
          emissiveIntensity={config.glowIntensity * 2} 
        />
      </mesh>

      {/* 4. Shoulder joints and floating arms */}
      {/* Left Shoulder */}
      <mesh position={[-0.4, -0.25, 0]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      {/* Left Arm */}
      <mesh position={[-0.5, -0.45, 0.05]} rotation={[0.2, 0, 0.1]}>
        <capsuleGeometry args={[0.04, 0.25, 4, 8]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} />
      </mesh>

      {/* Right Shoulder */}
      <mesh position={[0.4, -0.25, 0]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      {/* Right Arm */}
      <mesh position={[0.5, -0.45, 0.05]} rotation={[0.2, 0, -0.1]}>
        <capsuleGeometry args={[0.04, 0.25, 4, 8]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} />
      </mesh>

      {/* 5. Head Assembly */}
      <group position={[0, 0.35, 0]}>
        {/* Head Shell */}
        <mesh ref={headRef}>
          <boxGeometry args={[0.55, 0.45, 0.45]} />
          <meshStandardMaterial 
            color="#0b1329" 
            roughness={0.2} 
            metalness={0.8} 
            bumpScale={0.05}
          />
        </mesh>

        {/* Visor / Face Screen */}
        <mesh position={[0, 0, 0.21]}>
          <boxGeometry args={[0.45, 0.3, 0.02]} />
          <meshStandardMaterial 
            color="#020617" 
            roughness={0.1}
          />
        </mesh>

        {/* Glowing Eyes */}
        {/* Left Eye */}
        <mesh ref={leftEyeRef} position={[-0.13, 0.02, 0.23]}>
          <sphereGeometry args={[0.045, 16, 16]} />
          <meshStandardMaterial 
            color={config.color} 
            emissive={config.color} 
            emissiveIntensity={config.glowIntensity * 2.5} 
          />
        </mesh>

        {/* Right Eye */}
        <mesh ref={rightEyeRef} position={[0.13, 0.02, 0.23]}>
          <sphereGeometry args={[0.045, 16, 16]} />
          <meshStandardMaterial 
            color={config.color} 
            emissive={config.color} 
            emissiveIntensity={config.glowIntensity * 2.5} 
          />
        </mesh>

        {/* Antenna Stem */}
        <mesh position={[0, 0.28, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.15, 8]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
        
        {/* Antenna Tip (Glowing Beacon) */}
        <mesh position={[0, 0.37, 0]}>
          <sphereGeometry args={[0.04, 16, 16]} />
          <meshStandardMaterial 
            color={config.color} 
            emissive={config.color} 
            emissiveIntensity={config.glowIntensity * 3} 
          />
        </mesh>
      </group>

      {/* 6. Context-Specific Accessories */}
      {/* Revision Book Accessory */}
        {state === "revision_ready" && (
          <group ref={revisionBookRef} position={[0, 0.85, 0]} rotation={[0.2, 0, 0.1]}>
            <mesh>
              <boxGeometry args={[0.28, 0.2, 0.06]} />
              <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={0.5} />
            </mesh>
            <mesh position={[0, 0, 0.031]}>
              <boxGeometry args={[0.26, 0.18, 0.005]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
          </group>
        )}

      {/* Challenge Sword/Shield Accessory */}
        {state === "challenge_ready" && (
          <group ref={challengePrismRef} position={[0, 0.85, 0]} rotation={[0.2, 0, 0]}>
            {/* Glowing training prism */}
            <mesh>
              <octahedronGeometry args={[0.15]} />
              <meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={1.5} wireframe />
            </mesh>
          </group>
        )}

      {/* Mastery Badge Ring Orbit */}
        {state === "mastery_unlocked" && (
          <mesh ref={masteryRingRef} position={[0, 0, 0]}>
            <torusGeometry args={[0.7, 0.015, 8, 48]} />
            <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={2} />
          </mesh>
        )}
    </group>
  );
}

// GLTF model wrapper component (lazy loads and handles glb file structure)
function GltfModel({ state }: CompanionCharacterProps) {
  // Safe load GLTF. It will draw from the public folder.
  const { scene, animations } = useGLTF(MODEL_PATH);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);

  // Set up animations
  useEffect(() => {
    if (scene && animations && animations.length > 0) {
      mixerRef.current = new THREE.AnimationMixer(scene);
      
      // Attempt to find animation matching active state name
      let clip = THREE.AnimationClip.findByName(animations, state);
      if (!clip) {
        // Fallback to first animation if specific state clip not found
        clip = animations[0];
      }
      
      const action = mixerRef.current.clipAction(clip);
      action.reset().fadeIn(0.2).play();

      return () => {
        action.fadeOut(0.2);
      };
    }
  }, [scene, animations, state]);

  // Update mixer animations in R3F frame loop
  useFrame((_, delta) => {
    if (mixerRef.current) {
      mixerRef.current.update(delta);
    }
  });

  return <primitive object={scene} scale={1.2} position={[0, -0.7, 0]} />;
}
