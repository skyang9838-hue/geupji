import { TIERS, type Division, type Standing } from "@/lib/stats/tiers";

const ROMAN = ["", "I", "II", "III", "IV"] as const;
const grouped = new Intl.NumberFormat("ko-KR");

export function romanDivision(division: Division): string {
  return ROMAN[division];
}

/** "다이아몬드 II", or just "챌린저" for the apex tiers. */
export function formatTier(s: Standing): string {
  return s.division ? `${s.tier.name} ${romanDivision(s.division)}` : s.tier.name;
}

/** "2.65급지" — two decimals, since the tier bounds are two decimals (2026-11-30). */
export function formatGeupji(s: Standing): string {
  return `${geupjiLabel(s.geupji)}급지`;
}

/**
 * Two decimals, rounded up: a tier owns (better bound, worse bound], so 3.431
 * (gold) reads 3.44, never the platinum-looking 3.43. The slack absorbs the
 * error of a price rounded to whole 만원.
 */
export function geupjiLabel(g: number): string {
  return (Math.ceil(g * 100 - 1e-3) / 100).toFixed(2);
}

export function formatLp(s: Standing): string {
  return `${grouped.format(s.lp)} LP`;
}

/** "다이아몬드 I까지 5,500만" — the next rung and the money between. Null at the top. */
export function formatClimb(s: Standing): string | null {
  if (s.toNext === null) return null;
  const next =
    s.division && s.division > 1
      ? `${s.tier.name} ${romanDivision((s.division - 1) as Division)}`
      : TIERS[s.tier.level - 1].name;
  return `${next}까지 ${amount(s.toNext)}`;
}

/** "5,500만", "2억 9,000만", "15억" */
function amount(manwon: number): string {
  const eok = Math.floor(manwon / 10000);
  const man = manwon % 10000;
  if (eok === 0) return `${grouped.format(man)}만`;
  return man === 0 ? `${eok}억` : `${eok}억 ${grouped.format(man)}만`;
}
