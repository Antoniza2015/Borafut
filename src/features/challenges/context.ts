import { createContext, useContext } from "react";
import type { Challenge, ChallengeActor, ChallengeCommand, ChallengeGroup } from "./domain";
export interface ChallengesState {
  groups: ChallengeGroup[];
  items: Challenge[];
  actor: ChallengeActor;
  prototype: boolean;
  busy: boolean;
  setExampleActor: (actor: ChallengeActor) => void;
  execute: (command: ChallengeCommand) => Promise<boolean>;
}
export const ChallengesContext = createContext<ChallengesState | null>(null);
export function useChallenges() {
  const value = useContext(ChallengesContext);
  if (!value) throw new Error("Desafios indisponíveis.");
  return value;
}
