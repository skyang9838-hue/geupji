import type { TierId } from "@/lib/stats/tiers";

/** 지도 전용: 티어 10개를 파랑 5단계로 묶는다. 높은 급지일수록 밝다 (어두운 지도). */
export const MAP_STEPS: { color: string; tiers: [TierId, TierId] }[] = [
  { color: "#d6ecff", tiers: ["challenger", "grandmaster"] },
  { color: "#80c2ff", tiers: ["master", "diamond"] },
  { color: "#2f8df5", tiers: ["emerald", "platinum"] },
  { color: "#1d5cb5", tiers: ["gold", "silver"] },
  { color: "#163866", tiers: ["bronze", "iron"] },
];

export function mapColor(tier: TierId): string {
  return MAP_STEPS.find((s) => s.tiers.includes(tier))!.color;
}
