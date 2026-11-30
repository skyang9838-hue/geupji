import { describe, expect, it } from "vitest";
import { FROZEN_UNTIL, mergeFrozenHistory, type FrozenPoint } from "./frozen-history";
import type { HistoryPoint } from "./snapshot";

const live: HistoryPoint[] = [
  { ym: "201411", priceManwon: null },
  { ym: "201412", priceManwon: null },
  { ym: "201501", priceManwon: 50000 },
  { ym: "201502", priceManwon: 51000, leaderName: "옛단지" },
];

describe("mergeFrozenHistory", () => {
  it("fills months before the cutoff from the frozen file and keeps the rest", () => {
    const frozen: FrozenPoint[] = [
      { ym: "201411", priceManwon: 40000, leader: "오늘대장" },
      { ym: "201412", priceManwon: 41000, leader: "옛단지" },
    ];
    expect(mergeFrozenHistory(live, frozen, "오늘대장")).toEqual([
      { ym: "201411", priceManwon: 40000 },
      { ym: "201412", priceManwon: 41000, leaderName: "옛단지" },
      { ym: "201501", priceManwon: 50000 },
      { ym: "201502", priceManwon: 51000, leaderName: "옛단지" },
    ]);
  });

  it("never overwrites months from the cutoff on", () => {
    const frozen: FrozenPoint[] = [{ ym: FROZEN_UNTIL, priceManwon: 1, leader: "x" }];
    expect(mergeFrozenHistory(live, frozen, "오늘대장")).toEqual(live);
  });

  it("keeps the database value when the frozen file has no month for it", () => {
    const withOld: HistoryPoint[] = [{ ym: "201001", priceManwon: 30000 }, ...live];
    expect(mergeFrozenHistory(withOld, [], "오늘대장")[0]).toEqual({ ym: "201001", priceManwon: 30000 });
  });

  it("leaves history alone when the region has no frozen file", () => {
    expect(mergeFrozenHistory(live, undefined, "오늘대장")).toBe(live);
  });

  it("names the old leader even when today's leader is unknown", () => {
    const frozen: FrozenPoint[] = [{ ym: "201412", priceManwon: 41000, leader: "옛단지" }];
    expect(mergeFrozenHistory(live, frozen, null)[1]).toEqual({ ym: "201412", priceManwon: 41000, leaderName: "옛단지" });
  });
});
