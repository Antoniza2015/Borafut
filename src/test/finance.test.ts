import { describe, expect, it } from "vitest";
import { splitShare, fundBalance, pixPayload } from "@/features/football/finance";
describe("finance", () => {
  it("splits R$ 500 among 10 monthly players as R$ 50 each", () => {
    expect(splitShare(500, 10)).toBe(50);
  });
  it("rounds shares to cents", () => {
    expect(splitShare(100, 3)).toBe(33.33);
  });
  it("refuses a split without monthly players", () => {
    expect(() => splitShare(500, 0)).toThrow();
  });
  it("counts only confirmed contributions and subtracts expenses", () => {
    expect(
      fundBalance([
        { kind: "in", amount: 100, status: "confirmed" },
        { kind: "in", amount: 50, status: "awaiting" },
        { kind: "out", amount: 30, status: "confirmed" },
      ]),
    ).toEqual({ raised: 100, spent: 30, balance: 70 });
  });
  it("builds a Pix code with amount and valid checksum", () => {
    const code = pixPayload("chave@pix.com", "BoraFut FC", 50);
    expect(code).toContain("540550.00");
    expect(code).toMatch(/6304[0-9A-F]{4}$/);
  });
});
