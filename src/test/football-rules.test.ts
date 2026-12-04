import { describe, it, expect } from "vitest";
import {
  confirmDemo,
  drawTeams,
  generalOpen,
  validateRating,
  ratingTone,
  monthlyRanking,
  recalculatePresence,
  workspaceSchema,
  type Member,
  type Match,
  type Workspace,
} from "@/features/football/domain";
const member = (
  id: string,
  pos: Member["playing_position"] = "Meio-Campo",
  type: Member["player_type"] = "Mensalista",
  level = 3,
): Member => ({
  id,
  group_id: "g",
  user_id: id,
  nickname: id,
  playing_position: pos,
  player_type: type,
  initial_level: level,
});
const match: Match = {
  id: "m",
  group_id: "g",
  starts_at: "2026-11-26T23:00:00Z",
  priority_until: "2026-11-25T23:00:00Z",
  venue: "Arena",
  address: "Centro",
  venue_phone: "",
  line_limit: 14,
  keeper_limit: 2,
  general_open: false,
  status: "open",
};
const workspace = (members: Member[]): Workspace => ({
  group: { id: "g", name: "Grupo", invite_code: "code", is_demo: true },
  members,
  matches: [match],
  attendance: [],
  ratings: [],
  stats: [],
  draws: [],
});
describe("Football business rules", () => {
  it("accepts only initial skill levels from 1 to 5 stars", () => {
    for (const level of [0, 6, 2.5])
      expect(
        workspaceSchema.safeParse(workspace([member("a", "Meio-Campo", "Mensalista", level)]))
          .success,
      ).toBe(false);
    for (const level of [1, 5])
      expect(
        workspaceSchema.safeParse(workspace([member("a", "Meio-Campo", "Mensalista", level)]))
          .success,
      ).toBe(true);
  });
  it("keeps attendance stable after a participant changes profile position", () => {
    const keeper = member("keeper", "Goleiro");
    const w = confirmDemo(
      workspace([keeper]),
      match,
      keeper,
      true,
      Date.parse("2026-11-24T12:00:00Z"),
    );
    const changed = recalculatePresence(
      w.attendance,
      [{ ...keeper, playing_position: "Atacante" }],
      match,
    );
    expect(changed[0]?.is_keeper).toBe(true);
    expect(changed[0]?.status).toBe("confirmed");
  });
  it("uses the local match month at a UTC month boundary", () => {
    const w = workspace([member("a")]);
    w.matches = [{ ...match, status: "closed", starts_at: "2026-11-01T01:00:00Z" }];
    w.stats = [{ match_id: "m", member_id: "a", goals: 2, assists: 0 }];
    expect(monthlyRanking(w, "2026-10", "goals")[0]?.value).toBe(2);
    expect(monthlyRanking(w, "2026-11", "goals")[0]?.value).toBe(0);
  });
  it("reserves phase one to monthly players", () => {
    const p = member("avulso", "Atacante", "Avulso");
    expect(() =>
      confirmDemo(workspace([p]), match, p, true, Date.parse("2026-11-24T12:00:00Z")),
    ).toThrow("mensalistas");
  });
  it("opens phase two at the exact priority deadline", () => {
    expect(generalOpen(match, Date.parse(match.priority_until) - 1)).toBe(false);
    expect(generalOpen(match, Date.parse(match.priority_until))).toBe(true);
  });
  it("supports manual release before the priority deadline", () => {
    expect(generalOpen({ ...match, general_open: true }, Date.parse("2026-11-24T12:00:00Z"))).toBe(
      true,
    );
  });
  it("keeps 14 line slots and 2 goalkeeper slots separate", () => {
    const members = [
      ...Array.from({ length: 15 }, (_, i) => member(`p${i}`)),
      ...Array.from({ length: 3 }, (_, i) => member(`k${i}`, "Goleiro")),
    ];
    let w = workspace(members);
    members.forEach((p, i) => {
      w = confirmDemo(w, match, p, true, Date.parse("2026-11-24T12:00:00Z") + i);
    });
    expect(w.attendance.filter((a) => a.status === "confirmed")).toHaveLength(16);
    expect(w.attendance.filter((a) => a.status === "waiting")).toHaveLength(2);
    expect(w.attendance.find((a) => a.member_id === "p14")?.status).toBe("waiting");
    expect(w.attendance.find((a) => a.member_id === "k2")?.status).toBe("waiting");
  });
  it("promotes the oldest waiting player when a slot opens", () => {
    const m = { ...match, line_limit: 1 };
    const first = member("first"),
      second = member("second"),
      third = member("third");
    let w = workspace([first, second, third]);
    [first, second, third].forEach((p, i) => {
      w = confirmDemo(w, m, p, true, Date.parse("2026-11-24T12:00:00Z") + i);
    });
    w = confirmDemo(w, m, first, false);
    expect(w.attendance.find((a) => a.member_id === "second")?.status).toBe("confirmed");
    expect(w.attendance.find((a) => a.member_id === "third")?.status).toBe("waiting");
  });
  it.each(["random", "position", "balanced"] as const)(
    "assigns exactly one goalkeeper and every confirmed player once in %s mode",
    (mode) => {
      const players = [
        member("k1", "Goleiro"),
        member("k2", "Goleiro"),
        ...Array.from({ length: 14 }, (_, i) =>
          member(`p${i}`, i % 2 ? "Defensor" : "Atacante", "Mensalista", (i % 5) + 1),
        ),
      ];
      const teams = drawTeams(
        players,
        2,
        mode,
        (id) => (players.find((p) => p.id === id)?.initial_level ?? 3) * 2,
        () => 0.42,
      );
      expect(teams.map((t) => t.filter((p) => p.playing_position === "Goleiro").length)).toEqual([
        1, 1,
      ]);
      expect(teams.map((t) => t.length)).toEqual([8, 8]);
      expect(new Set(teams.flat().map((p) => p.id)).size).toBe(16);
    },
  );
  it("requires three goalkeepers for three teams", () => {
    expect(() =>
      drawTeams([member("k1", "Goleiro"), member("k2", "Goleiro")], 3, "random", () => 6),
    ).toThrow("3 goleiros");
  });
  it("blocks ratings before the match closes", () => {
    expect(() => validateRating(workspace([]), match, "a", "b", 7)).toThrow("Encerre");
  });
  it("allows only participants to rate other participants", () => {
    const w = workspace([member("a"), member("b"), member("c")]);
    w.attendance = [
      {
        match_id: "m",
        member_id: "a",
        entry_type: "Mensalista",
        joined_at: "",
        status: "confirmed",
      },
      {
        match_id: "m",
        member_id: "b",
        entry_type: "Mensalista",
        joined_at: "",
        status: "confirmed",
      },
    ];
    const m = { ...match, status: "closed" as const };
    expect(() => validateRating(w, m, "a", "a", 7)).toThrow("si mesmo");
    expect(() => validateRating(w, m, "c", "b", 7)).toThrow("participantes");
    expect(() => validateRating(w, m, "a", "b", 7)).not.toThrow();
  });
  it("enforces scores from 3.0 to 10.0 in 0.5 steps", () => {
    const w = workspace([member("a"), member("b")]);
    w.attendance = ["a", "b"].map((id) => ({
      match_id: "m",
      member_id: id,
      entry_type: "Mensalista",
      joined_at: "",
      status: "confirmed",
    }));
    const m = { ...match, status: "closed" as const };
    for (const score of [2.5, 10.5, 7.2])
      expect(() => validateRating(w, m, "a", "b", score)).toThrow("3 a 10");
    for (const score of [3, 3.5, 10])
      expect(() => validateRating(w, m, "a", "b", score)).not.toThrow();
  });
  it("uses requested Sofascore color thresholds", () => {
    expect(ratingTone(8)).toBe("blue");
    expect(ratingTone(7)).toBe("green");
    expect(ratingTone(6)).toBe("yellow");
    expect(ratingTone(5.5)).toBe("red");
  });
  it("counts monthly average goals and attendance only for closed matches in that month", () => {
    const w = workspace([member("a")]);
    w.matches = [
      { ...match, status: "closed" },
      { ...match, id: "old", status: "closed", starts_at: "2026-10-26T23:00:00Z" },
      { ...match, id: "active" },
    ];
    w.stats = [
      { match_id: "m", member_id: "a", goals: 3, assists: 2 },
      { match_id: "old", member_id: "a", goals: 99, assists: 0 },
    ];
    w.ratings = [
      { match_id: "m", rater_id: "b", target_id: "a", score: 8 },
      { match_id: "m", rater_id: "c", target_id: "a", score: 7 },
      { match_id: "old", rater_id: "c", target_id: "a", score: 3 },
    ];
    w.attendance = ["m", "old", "active"].map((id) => ({
      match_id: id,
      member_id: "a",
      joined_at: "",
      entry_type: "Mensalista",
      status: "confirmed",
    }));
    expect(monthlyRanking(w, "2026-11", "goals")[0]?.value).toBe(3);
    expect(monthlyRanking(w, "2026-11", "attendance")[0]?.value).toBe(1);
    expect(monthlyRanking(w, "2026-11", "average")[0]?.value).toBe(7.5);
  });
});
