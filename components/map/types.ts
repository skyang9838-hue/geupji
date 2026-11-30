import type { TierId } from "@/lib/stats/tiers";

/** 지도에 칠할 지역 하나. 계산은 판 스냅숏에서 끝났고 여기는 보여 줄 글자만. */
export interface MapRegion {
  slug: string;
  name: string;
  area: string;
  sido: string;
  /** 판에 순위가 없으면 null (대표가 없음) */
  tier: TierId | null;
  tierLabel: string | null;
  geupji: string | null;
  rank: number | null;
  priceEok: string | null;
  leaderName: string | null;
}

/** 범례 한 줄: 티어 하나 (2026-11-30부터 티어마다, 올리면 그 티어만 밝게) */
export interface MapLegendItem {
  tier: TierId;
  name: string;
  count: number;
  /** 평소 지도 색 (파랑 5단계 중 하나) */
  color: string;
}

/** 첫 화면·바로가기 묶음 */
export interface MapJump {
  key: string;
  label: string;
  slugs: string[];
}
