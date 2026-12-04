import { applyChallengeCommand, type Challenge, type ChallengeActor, type ChallengeCommand, type ChallengeGroup } from "./domain";

// Replace this adapter with authenticated, server-authorized persistence in the next stage.
// Instances belong to one provider, never a module-level singleton or browser storage.
export interface ChallengeRepository {
  list(): Promise<Challenge[]>;
  execute(command: ChallengeCommand, actor: ChallengeActor): Promise<Challenge[]>;
}
export function createLocalChallengeRepository(initial: Challenge[]): ChallengeRepository {
  let items = structuredClone(initial);
  return {
    async list() { return structuredClone(items); },
    async execute(command, actor) {
      items = applyChallengeCommand(items, command, actor);
      return structuredClone(items);
    },
  };
}
export function exampleGroups(ownId: string, ownName: string): ChallengeGroup[] {
  return [
    { id: ownId, name: ownName, city: "Santos/SP", schedule: "Quintas · 20h", level: 3.5, wins: 0, losses: 0, draws: 0 },
    { id: "example-vila", name: "Vila Belmiro Society", city: "Santos/SP", schedule: "Terças · 21h", level: 3.8, wins: 8, losses: 3, draws: 2 },
    { id: "example-ponta", name: "Ponta da Praia FC", city: "Santos/SP", schedule: "Sábados · 09h", level: 3.2, wins: 5, losses: 4, draws: 1 },
    { id: "example-guaruja", name: "Guarujá United", city: "Guarujá/SP", schedule: "Quartas · 20h30", level: 4.1, wins: 12, losses: 5, draws: 3 },
    { id: "example-sv", name: "São Vicente Atlético", city: "São Vicente/SP", schedule: "Sextas · 19h", level: 3.4, wins: 6, losses: 5, draws: 2 },
  ];
}
export function exampleChallenges(ownId: string): Challenge[] {
  const base = { totalCost: 240, homeShare: 50, score: null, approvals: [], officialBy: null };
  return [
    { ...base, id: "example-received", homeId: "example-vila", awayId: ownId, startsAt: "2026-12-12T20:00:00-03:00", venue: "Arena da Vila · Santos", message: "Bora fazer um contra? A quadra fica meio a meio!", status: "pending" },
    { ...base, id: "example-played", homeId: ownId, awayId: "example-ponta", startsAt: "2026-12-01T20:00:00-03:00", venue: "Arena Ponta da Praia", message: "Amistoso da semana", status: "accepted" },
    { ...base, id: "example-finished", homeId: "example-guaruja", awayId: ownId, startsAt: "2026-11-28T19:00:00-03:00", venue: "Society Guarujá", message: "", status: "finished", score: { home: 4, away: 5 }, approvals: ["example-guaruja", ownId], officialBy: "both" },
  ];
}
