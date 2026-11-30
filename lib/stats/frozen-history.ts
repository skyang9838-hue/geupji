import type { HistoryPoint } from "./snapshot";

/**
 * 운영 DB(Neon 무료)는 84㎡ 실거래를 2015-01부터만 들고 있다.
 * 그 앞(2006-01~2014-12) 월별 대표가·대장은 로컬 전체 DB로 한 번 계산해
 * `data/history-2006-2014.json`에 얼려 두고, 판을 발행할 때 앞에 붙인다.
 */
export const FROZEN_UNTIL = "201501";

export interface FrozenPoint {
  ym: string;
  priceManwon: number | null;
  /** 그달 대장 단지 이름 (오늘 대장이어도 적어 둔다 — 오늘 대장은 나중에 바뀔 수 있다). */
  leader: string | null;
}

export interface FrozenHistoryFile {
  generatedAt: string;
  until: string;
  regions: Record<string, FrozenPoint[]>;
}

/** Months before FROZEN_UNTIL come from the frozen file when it has them; later months are never touched. */
export function mergeFrozenHistory(
  history: HistoryPoint[],
  frozen: FrozenPoint[] | undefined,
  todayLeaderName: string | null,
): HistoryPoint[] {
  if (!frozen) return history;
  const byYm = new Map(frozen.filter((p) => p.ym < FROZEN_UNTIL).map((p) => [p.ym, p]));
  return history.map((point) => {
    const old = point.ym < FROZEN_UNTIL ? byYm.get(point.ym) : undefined;
    if (!old) return point;
    const merged: HistoryPoint = { ym: point.ym, priceManwon: old.priceManwon };
    if (old.leader && old.leader !== todayLeaderName) merged.leaderName = old.leader;
    return merged;
  });
}
