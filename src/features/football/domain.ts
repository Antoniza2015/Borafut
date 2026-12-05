import { z } from "zod";
export const DEMO_GROUP = "11111111-1111-4111-8111-111111111111";
export const positions = ["Goleiro", "Defensor", "Meio-Campo", "Atacante"] as const;
const memberSchema = z.object({
  id: z.string(),
  group_id: z.string(),
  user_id: z.string().nullable(),
  nickname: z.string(),
  playing_position: z.enum(positions),
  player_type: z.enum(["Mensalista", "Avulso"]),
  initial_level: z.number().int().min(1).max(5),
});
const matchSchema = z.object({
  id: z.string(),
  group_id: z.string(),
  starts_at: z.string(),
  priority_until: z.string(),
  venue: z.string(),
  address: z.string(),
  venue_phone: z.string(),
  line_limit: z.number(),
  keeper_limit: z.number(),
  general_open: z.boolean(),
  status: z.enum(["open", "closed"]),
  public_avulsos: z.boolean().default(false),
  avulso_fee: z.coerce.number().default(0),
  city: z.string().default("Santos"),
});
const presenceSchema = z.object({
  match_id: z.string(),
  member_id: z.string(),
  joined_at: z.string(),
  entry_type: z.enum(["Mensalista", "Avulso"]),
  status: z.enum(["confirmed", "waiting"]),
  is_keeper: z.boolean().optional(),
});
export const workspaceSchema = z.object({
  group: z.object({
    id: z.string(),
    name: z.string(),
    invite_code: z.string(),
    is_demo: z.boolean(),
  }),
  members: z.array(memberSchema),
  matches: z.array(matchSchema),
  attendance: z.array(presenceSchema),
  ratings: z.array(
    z.object({
      match_id: z.string(),
      rater_id: z.string(),
      target_id: z.string(),
      score: z.number(),
    }),
  ),
  stats: z.array(
    z.object({
      match_id: z.string(),
      member_id: z.string(),
      goals: z.number(),
      assists: z.number(),
    }),
  ),
  draws: z.array(
    z.object({ match_id: z.string(), mode: z.string(), teams: z.array(z.array(z.string())) }),
  ),
});
export type Workspace = z.infer<typeof workspaceSchema>;
export type Member = z.infer<typeof memberSchema>;
export type Match = z.infer<typeof matchSchema>;
export type Presence = z.infer<typeof presenceSchema>;
export type DrawMode = "random" | "position" | "balanced";
export function generalOpen(match: Match, now = Date.now()) {
  return match.general_open || now >= new Date(match.priority_until).getTime();
}
export function recalculatePresence(
  entries: Presence[],
  members: Member[],
  match: Match,
): Presence[] {
  const counts = { keeper: 0, line: 0 };
  return [...entries]
    .sort(
      (a, b) => a.joined_at.localeCompare(b.joined_at) || a.member_id.localeCompare(b.member_id),
    )
    .map((entry) => {
      if (entry.match_id !== match.id) return entry;
      const member = members.find((p) => p.id === entry.member_id);
      const isKeeper = entry.is_keeper ?? member?.playing_position === "Goleiro";
      const key = isKeeper ? "keeper" : "line";
      counts[key]++;
      return {
        ...entry,
        is_keeper: isKeeper,
        status:
          counts[key] <= (key === "keeper" ? match.keeper_limit : match.line_limit)
            ? "confirmed"
            : "waiting",
      };
    });
}
export function confirmDemo(
  w: Workspace,
  match: Match,
  member: Member,
  going: boolean,
  now = Date.now(),
): Workspace {
  if (match.status === "closed") throw new Error("Esta partida já foi encerrada.");
  if (going && member.player_type === "Avulso" && !generalOpen(match, now))
    throw new Error("A pré-lista está reservada aos mensalistas.");
  let entries = w.attendance.filter((a) => a.match_id !== match.id || a.member_id !== member.id);
  if (going) {
    const existing = w.attendance.find((a) => a.match_id === match.id && a.member_id === member.id);
    entries.push(
      existing ?? {
        match_id: match.id,
        member_id: member.id,
        joined_at: new Date(now).toISOString(),
        entry_type: member.player_type,
        is_keeper: member.playing_position === "Goleiro",
        status: "waiting",
      },
    );
  }
  return { ...w, attendance: recalculatePresence(entries, w.members, match) };
}
export function average(w: Workspace, id: string, matchId?: string) {
  const ratings = w.ratings.filter(
    (r) => r.target_id === id && (!matchId || r.match_id === matchId),
  );
  return ratings.length ? ratings.reduce((s, r) => s + r.score, 0) / ratings.length : null;
}
export function ratingTone(value: number | null) {
  return value === null
    ? "none"
    : value >= 8
      ? "blue"
      : value >= 7
        ? "green"
        : value >= 6
          ? "yellow"
          : "red";
}
export function validateRating(
  w: Workspace,
  match: Match,
  rater: string,
  target: string,
  score: number,
) {
  if (match.status !== "closed") throw new Error("Encerre a partida antes de avaliar.");
  if (rater === target) throw new Error("Você não pode avaliar a si mesmo.");
  if (
    ![rater, target].every((id) =>
      w.attendance.some(
        (a) => a.match_id === match.id && a.member_id === id && a.status === "confirmed",
      ),
    )
  )
    throw new Error("Somente participantes podem avaliar os demais participantes.");
  if (score < 3 || score > 10 || !Number.isInteger(score * 2))
    throw new Error("A nota deve ser de 3 a 10, em intervalos de 0,5.");
}
function shuffled<T>(values: T[], random: () => number) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const a = result[i],
      b = result[j];
    if (a !== undefined && b !== undefined) {
      result[i] = b;
      result[j] = a;
    }
  }
  return result;
}
export function drawTeams(
  members: Member[],
  count: number,
  mode: DrawMode,
  overall: (id: string) => number,
  random = Math.random,
): Member[][] {
  if (count !== 2 && count !== 3) throw new Error("Escolha 2 ou 3 times.");
  const keepers = shuffled(
    members.filter((p) => p.playing_position === "Goleiro"),
    random,
  );
  if (keepers.length !== count)
    throw new Error(`Para ${count} times, confirme exatamente ${count} goleiros.`);
  const teams = keepers.map((k) => [k]);
  const limits = Array.from(
    { length: count },
    (_, i) => Math.floor(members.length / count) + (i < members.length % count ? 1 : 0),
  );
  let players = shuffled(
    members.filter((p) => p.playing_position !== "Goleiro"),
    random,
  );
  if (mode !== "random")
    players.sort(
      (a, b) =>
        a.playing_position.localeCompare(b.playing_position) ||
        (mode === "balanced" ? overall(b.id) - overall(a.id) : 0),
    );
  for (const p of players) {
    const available = teams
      .map((t, i) => ({
        t,
        i,
        positions: t.filter((m) => m.playing_position === p.playing_position).length,
        total: t.reduce((s, m) => s + overall(m.id), 0),
      }))
      .filter((x) => x.t.length < (limits[x.i] ?? 0));
    available.sort((a, b) =>
      mode === "random"
        ? a.t.length - b.t.length
        : a.positions - b.positions ||
          (mode === "balanced" ? a.total - b.total : a.t.length - b.t.length),
    );
    const chosen = available[0];
    if (chosen) chosen.t.push(p);
  }
  return teams;
}
export function monthlyRanking(
  w: Workspace,
  month: string,
  metric: "average" | "goals" | "attendance",
) {
  const matches = new Set(
    w.matches
      .filter((m) => m.status === "closed" && monthKey(m.starts_at) === month)
      .map((m) => m.id),
  );
  return w.members
    .map((member) => {
      const values = w.ratings.filter((r) => r.target_id === member.id && matches.has(r.match_id));
      const mean = values.length ? values.reduce((s, r) => s + r.score, 0) / values.length : null;
      const goals = w.stats
        .filter((s) => s.member_id === member.id && matches.has(s.match_id))
        .reduce((s, r) => s + r.goals, 0);
      const assists = w.stats
        .filter((s) => s.member_id === member.id && matches.has(s.match_id))
        .reduce((s, r) => s + r.assists, 0);
      const attendance = w.attendance.filter(
        (a) => a.member_id === member.id && a.status === "confirmed" && matches.has(a.match_id),
      ).length;
      return {
        member,
        mean,
        goals,
        assists,
        attendance,
        value: metric === "average" ? (mean ?? 0) : metric === "goals" ? goals : attendance,
      };
    })
    .sort((a, b) => b.value - a.value || a.member.nickname.localeCompare(b.member.nickname));
}
export function matchDate(match: Match) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    timeZone: "America/Fortaleza",
  }).format(new Date(match.starts_at));
}
export function monthKey(iso: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    timeZone: "America/Fortaleza",
  }).formatToParts(new Date(iso));
  return `${parts.find((p) => p.type === "year")?.value}-${parts.find((p) => p.type === "month")?.value}`;
}
export function matchTime(match: Match) {
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Fortaleza",
  }).format(new Date(match.starts_at));
}
export function initials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}
