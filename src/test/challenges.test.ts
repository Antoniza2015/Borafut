import { describe, expect, it } from "vitest";
import { applyChallengeCommand, challengeHistory, costShares, type Challenge } from "@/features/challenges/domain";
import { createLocalChallengeRepository } from "@/features/challenges/repository";
const now = Date.parse("2026-12-03T16:25:00Z");
const home = { groupId: "a", admin: true }, away = { groupId: "b", admin: true };
const pending: Challenge = { id: "c", homeId: "a", awayId: "b", startsAt: "2026-12-12T20:00:00-03:00", venue: "Arena Society", totalCost: 240, homeShare: 50, message: "Bora jogar!", status: "pending", score: null, approvals: [], officialBy: null };
const played: Challenge = { ...pending, status: "accepted", startsAt: "2026-12-01T20:00:00-03:00" };
describe("challenge rules", () => {
  it("splits the court cost 50/50 between groups", () => expect(costShares(240, 50)).toEqual({ home: 120, away: 120 }));
  it("allows only organizers to send challenges", () => expect(() => applyChallengeCommand([], { type: "create", challenge: pending }, { groupId: "a", admin: false }, now)).toThrow());
  it("creates a pending invitation with the proposed date, venue and cost", () => {
    expect(applyChallengeCommand([], { type: "create", challenge: pending }, home, now)[0]).toEqual(pending);
  });
  it("rejects a challenge against the same group", () => expect(() => applyChallengeCommand([], { type: "create", challenge: { ...pending, awayId: "a" } }, home, now)).toThrow());
  it("rejects a proposal in the past", () => expect(() => applyChallengeCommand([], { type: "create", challenge: { ...pending, startsAt: played.startsAt } }, home, now)).toThrow());
  it("only the challenged organizer can accept pending invitations", () => {
    expect(() => applyChallengeCommand([pending], { type: "respond", id: "c", accept: true }, home, now)).toThrow();
    expect(() => applyChallengeCommand([pending], { type: "respond", id: "c", accept: true }, { ...away, admin: false }, now)).toThrow();
    expect(applyChallengeCommand([pending], { type: "respond", id: "c", accept: true }, away, now)[0]?.status).toBe("accepted");
  });
  it("only the challenged organizer can decline pending invitations", () => {
    expect(() => applyChallengeCommand([pending], { type: "respond", id: "c", accept: false }, home, now)).toThrow();
    expect(applyChallengeCommand([pending], { type: "respond", id: "c", accept: false }, away, now)[0]?.status).toBe("declined");
  });
  it("does not record scores before an accepted game has happened", () => {
    expect(() => applyChallengeCommand([pending], { type: "score", id: "c", home: 5, away: 4 }, home, now)).toThrow();
    expect(() => applyChallengeCommand([{ ...pending, status: "accepted" }], { type: "score", id: "c", home: 5, away: 4 }, home, now)).toThrow();
  });
  it("only organizers of participating groups can record scores", () => {
    expect(() => applyChallengeCommand([played], { type: "score", id: "c", home: 5, away: 4 }, { groupId: "other", admin: true }, now)).toThrow();
    expect(() => applyChallengeCommand([played], { type: "score", id: "c", home: 5, away: 4 }, { ...home, admin: false }, now)).toThrow();
  });
  it("records 5 x 4 but keeps it out of official history until both confirm", () => {
    const scored = applyChallengeCommand([played], { type: "score", id: "c", home: 5, away: 4 }, home, now);
    expect(scored[0]?.score).toEqual({ home: 5, away: 4 });
    expect(challengeHistory("a", scored)).toEqual({ wins: 0, losses: 0, draws: 0 });
    const official = applyChallengeCommand(scored, { type: "confirm", id: "c" }, away, now);
    expect(official[0]?.officialBy).toBe("both");
    expect(official[0]?.status).toBe("finished");
    expect(challengeHistory("a", official)).toEqual({ wins: 1, losses: 0, draws: 0 });
    expect(challengeHistory("b", official)).toEqual({ wins: 0, losses: 1, draws: 0 });
  });
  it("also permits official validation by the home organizer, never the visitor", () => {
    const scored = applyChallengeCommand([played], { type: "score", id: "c", home: 5, away: 4 }, away, now);
    expect(() => applyChallengeCommand(scored, { type: "validate-home", id: "c" }, away, now)).toThrow();
    const result = applyChallengeCommand(scored, { type: "validate-home", id: "c" }, home, now);
    expect(result[0]?.status).toBe("finished");
    expect(result[0]?.officialBy).toBe("home");
  });
  it("resets approvals when a score is edited", () => {
    const scored = applyChallengeCommand([played], { type: "score", id: "c", home: 5, away: 4 }, home, now);
    const edited = applyChallengeCommand(scored, { type: "score", id: "c", home: 4, away: 4 }, away, now);
    expect(edited[0]?.approvals).toEqual(["b"]);
    expect(edited[0]?.status).toBe("accepted");
  });
  it("prevents edits to finalized results", () => {
    const scored = applyChallengeCommand([played], { type: "score", id: "c", home: 5, away: 4 }, home, now);
    const official = applyChallengeCommand(scored, { type: "confirm", id: "c" }, away, now);
    expect(() => applyChallengeCommand(official, { type: "score", id: "c", home: 0, away: 9 }, home, now)).toThrow();
  });
  it("does not count repeated confirmations as two group approvals", () => {
    const scored = applyChallengeCommand([played], { type: "score", id: "c", home: 5, away: 4 }, home, now);
    const result = applyChallengeCommand(scored, { type: "confirm", id: "c" }, home, now);
    expect(result[0]?.status).toBe("accepted");
    expect(result[0]?.approvals).toEqual(["a"]);
  });
  it("rejects negative or fractional goals", () => {
    expect(() => applyChallengeCommand([played], { type: "score", id: "c", home: -1, away: 4 }, home, now)).toThrow();
    expect(() => applyChallengeCommand([played], { type: "score", id: "c", home: 5, away: 4.5 }, home, now)).toThrow();
  });
  it("isolates local repositories and never changes input fixtures", async () => {
    const first = createLocalChallengeRepository([played]);
    const second = createLocalChallengeRepository([played]);
    await first.execute({ type: "score", id: "c", home: 5, away: 4 }, home);
    expect((await first.list())[0]?.score).toEqual({ home: 5, away: 4 });
    expect((await second.list())[0]?.score).toBeNull();
    expect(played.score).toBeNull();
  });
});
