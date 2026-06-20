import { type CompanionState, type CompanionSize } from "./companion-types";

export interface CompanionStateConfig {
  color: string; // Hex color for lights / mesh accents
  particleColor: string;
  particleCount: number;
  glowIntensity: number;
  floatingSpeed: number;
  floatingRange: number;
  description: string;
}

export const COMPANION_STATES: Record<CompanionState, CompanionStateConfig> = {
  idle: {
    color: "#a855f7", // Purple
    particleColor: "#c084fc",
    particleCount: 15,
    glowIntensity: 0.5,
    floatingSpeed: 1,
    floatingRange: 0.05,
    description: "Your study companion is breathing softly, waiting to train.",
  },
  preparing: {
    color: "#60a5fa", // Light Blue
    particleColor: "#93c5fd",
    particleCount: 20,
    glowIntensity: 0.7,
    floatingSpeed: 1.5,
    floatingRange: 0.08,
    description: "Companion is arranging the digital workspace.",
  },
  studying: {
    color: "#3b82f6", // Blue
    particleColor: "#60a5fa",
    particleCount: 30,
    glowIntensity: 0.8,
    floatingSpeed: 1.2,
    floatingRange: 0.06,
    description: "Companion is focused and writing notes.",
  },
  deep_focus: {
    color: "#10b981", // Green/Emerald
    particleColor: "#34d399",
    particleCount: 50,
    glowIntensity: 1.5,
    floatingSpeed: 0.5, // Slow breathing during deep focus
    floatingRange: 0.03,
    description: "Companion is in deep focus mode, surrounded by a calm emerald aura.",
  },
  thinking: {
    color: "#8b5cf6", // Purple/Violet
    particleColor: "#a78bfa",
    particleCount: 25,
    glowIntensity: 0.8,
    floatingSpeed: 0.8,
    floatingRange: 0.07,
    description: "Companion is pondering, with question particles floating around.",
  },
  confused: {
    color: "#ef4444", // Red
    particleColor: "#f87171",
    particleCount: 15,
    glowIntensity: 0.6,
    floatingSpeed: 2.0, // Tilted nervous floating
    floatingRange: 0.1,
    description: "Companion is feeling a bit confused. Take it step-by-step!",
  },
  encouraging: {
    color: "#f59e0b", // Amber
    particleColor: "#fbbf24",
    particleCount: 35,
    glowIntensity: 1.2,
    floatingSpeed: 1.8,
    floatingRange: 0.08,
    description: "Companion is cheering you on! Keep going, you're doing great!",
  },
  break: {
    color: "#14b8a6", // Teal
    particleColor: "#2dd4bf",
    particleCount: 20,
    glowIntensity: 0.5,
    floatingSpeed: 0.7,
    floatingRange: 0.04,
    description: "Companion is taking a stretch break and hydrating.",
  },
  celebrating: {
    color: "#ec4899", // Pink
    particleColor: "#f472b6",
    particleCount: 60,
    glowIntensity: 2.0,
    floatingSpeed: 2.5,
    floatingRange: 0.15,
    description: "Companion is celebrating your success with sparklers!",
  },
  mastery_unlocked: {
    color: "#fbbf24", // Gold
    particleColor: "#fcd34d",
    particleCount: 75,
    glowIntensity: 2.5,
    floatingSpeed: 1.0,
    floatingRange: 0.05,
    description: "Mastery unlocked! Orbiting belt shards shine around the companion.",
  },
  challenge_ready: {
    color: "#f97316", // Orange
    particleColor: "#fb923c",
    particleCount: 40,
    glowIntensity: 1.4,
    floatingSpeed: 1.6,
    floatingRange: 0.08,
    description: "Challenge ready. Companion is surrounded by a training aura.",
  },
  revision_ready: {
    color: "#06b6d4", // Cyan
    particleColor: "#22d3ee",
    particleCount: 30,
    glowIntensity: 1.0,
    floatingSpeed: 1.1,
    floatingRange: 0.06,
    description: "Concepts are due for revision. Companion is preparing the books.",
  },
  sleeping: {
    color: "#1e1b4b", // Dark Indigo
    particleColor: "#4338ca",
    particleCount: 5,
    glowIntensity: 0.2,
    floatingSpeed: 0.4,
    floatingRange: 0.02,
    description: "Companion is sleeping soundly. Zzz...",
  },
};

export const SIZE_CONFIGS: Record<CompanionSize, { width: string; height: string; cameraZ: number }> = {
  sm: { width: "80px", height: "80px", cameraZ: 3.5 },
  md: { width: "160px", height: "160px", cameraZ: 3.0 },
  lg: { width: "100%", height: "350px", cameraZ: 2.8 },
  hero: { width: "100%", height: "450px", cameraZ: 2.5 },
};
