export type ChallengeStatus = "pending" | "accepted" | "declined" | "finished";
export interface ChallengeGroup {
  id: string;
  name: string;
  city: string;
  schedule: string;
  level: number;
  wins: number;
  losses: number;
  draws: number;
}
export interface Challenge {
  id: string;
  homeId: string;
  awayId: string;
  startsAt: string;
  venue: string;
  totalCost: number;
  homeShare: number;
  message: string;
  status: ChallengeStatus;
  score: { home: number; away: number } | null;
  approvals: string[];
  officialBy: "both" | "home" | null;
}
export interface ChallengeActor { groupId: string; admin: boolean }
export type ChallengeCommand =
  | { type: "create"; challenge: Challenge }
  | { type: "respond"; id: string; accept: boolean }
  | { type: "score"; id: string; home: number; away: number }
  | { type: "confirm"; id: string }
  | { type: "validate-home"; id: string };
export const statusLabels: Record<ChallengeStatus, string> = {
  pending: "Pendente", accepted: "Aceito", declined: "Recusado", finished: "Finalizado",
};
export function applyChallengeCommand(items: Challenge[], command: ChallengeCommand, actor: ChallengeActor, now = Date.now()): Challenge[] {
  if (!actor.admin) throw new Error("Somente o organizador pode gerenciar desafios.");
  if (command.type === "create") {
    const c = command.challenge;
    if (c.homeId !== actor.groupId || c.homeId === c.awayId) throw new Error("Escolha outro grupo para desafiar.");
    if (!Number.isFinite(Date.parse(c.startsAt)) || Date.parse(c.startsAt) <= now) throw new Error("Escolha uma data e horário futuros.");
    if (c.venue.trim().length < 3) throw new Error("Informe o local da partida.");
    if (!Number.isFinite(c.totalCost) || c.totalCost < 0 || !Number.isFinite(c.homeShare) || c.homeShare < 0 || c.homeShare > 100) throw new Error("Informe um custo e uma divisão válidos.");
    if (c.status !== "pending" || c.score !== null || c.approvals.length || c.officialBy !== null) throw new Error("Novos desafios devem estar pendentes.");
    if (items.some((x) => x.id === c.id)) throw new Error("Este convite já existe.");
    if (items.some((x) => (x.status === "pending" || x.status === "accepted") && [x.homeId, x.awayId].includes(c.homeId) && [x.homeId, x.awayId].includes(c.awayId) && x.startsAt === c.startsAt)) throw new Error("Já existe um convite entre esses grupos neste horário.");
    return [{ ...c, venue: c.venue.trim(), message: c.message.trim() }, ...items];
  }
  const current = items.find((c) => c.id === command.id);
  if (!current || ![current.homeId, current.awayId].includes(actor.groupId)) throw new Error("Confronto não encontrado para seu grupo.");
  let next: Challenge = { ...current, approvals: [...current.approvals] };
  if (command.type === "respond") {
    if (current.awayId !== actor.groupId || current.status !== "pending") throw new Error("Só o organizador desafiado pode responder ao convite pendente.");
    if (command.accept && Date.parse(current.startsAt) <= now) throw new Error("O horário deste convite já passou.");
    next.status = command.accept ? "accepted" : "declined";
  } else {
    if (current.status !== "accepted" || Date.parse(current.startsAt) > now) throw new Error("Registre o resultado apenas após o confronto aceito acontecer.");
    if (command.type === "score") {
      if (![command.home, command.away].every((n) => Number.isInteger(n) && n >= 0)) throw new Error("Informe quantidades inteiras de gols, a partir de zero.");
      next = { ...next, score: { home: command.home, away: command.away }, approvals: [actor.groupId], officialBy: null };
    } else {
      if (!current.score) throw new Error("Registre um placar primeiro.");
      if (command.type === "validate-home") {
        if (actor.groupId !== current.homeId) throw new Error("Somente o organizador mandante pode validar o resultado.");
        next.status = "finished";
        next.officialBy = "home";
        next.approvals = Array.from(new Set([...next.approvals, actor.groupId]));
      } else {
        next.approvals = Array.from(new Set([...next.approvals, actor.groupId]));
        if ([current.homeId, current.awayId].every((id) => next.approvals.includes(id))) {
          next.status = "finished";
          next.officialBy = "both";
        }
      }
    }
  }
  return items.map((c) => c.id === next.id ? next : c);
}
export function challengeHistory(groupId: string, items: Challenge[]) {
  let wins = 0, losses = 0, draws = 0;
  for (const c of items) {
    if (c.status !== "finished" || !c.score || ![c.homeId, c.awayId].includes(groupId)) continue;
    const own = groupId === c.homeId ? c.score.home : c.score.away;
    const other = groupId === c.homeId ? c.score.away : c.score.home;
    if (own > other) wins++; else if (own < other) losses++; else draws++;
  }
  return { wins, losses, draws };
}
export function costShares(total: number, homePercent: number) {
  const home = Math.round(total * homePercent) / 100;
  return { home, away: Math.round((total - home) * 100) / 100 };
}
export function challengeDate(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "America/Fortaleza" }).format(new Date(iso));
}
