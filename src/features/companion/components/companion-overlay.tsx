import React from "react";
import { type CompanionState } from "../companion-types";
import { COMPANION_STATES } from "../companion-config";

interface CompanionOverlayProps {
  state: CompanionState;
}

export function CompanionOverlay({ state }: CompanionOverlayProps) {
  const config = COMPANION_STATES[state] || COMPANION_STATES.idle;
  
  return (
    <div className="sr-only" aria-live="polite">
      Active study companion state: {state.replace("_", " ")}. {config.description}
    </div>
  );
}
