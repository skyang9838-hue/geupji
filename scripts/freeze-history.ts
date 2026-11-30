/**
 * 2006-01~2014-12 월별 대표가·대장을 로컬 전체 DB로 계산해 data/history-2006-2014.json에 얼린다.
 * 운영 DB(Neon)는 2015년부터라, 판을 발행할 때 이 파일을 앞에 붙인다 (lib/stats/frozen-history.ts).
 *
 * 2006년부터 실거래가 다 들어 있는 로컬 DB(집 컴)에서만 돌린다. 지역을 늘리거나 대장 규칙을 바꾸면 다시 돌린다.
 *
 *   npx tsx scripts/freeze-history.ts            # 파일에 쓴다
 *   npx tsx scripts/freeze-history.ts --dry-run  # 지역별 첫 달·채운 달 수만 본다
 */
import { writeFileSync } from "node:fs";
import { config } from "dotenv";

config({ path: ".env.local" });

const OUT = "data/history-2006-2014.json";

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const url = process.env.DATABASE_URL ?? "";
  if (!/localhost|127\.0\.0\.1/.test(url)) throw new Error("로컬 DB에서만 돌린다 (DATABASE_URL이 localhost가 아님).");

  const { REGIONS } = await import("@/data/regions");
  const { prisma } = await import("@/lib/db");
  const { loadRegionHistories } = await import("@/lib/ingest/edition");
  const { buildRegionSnapshot } = await import("@/lib/stats/snapshot");
  const { FROZEN_UNTIL } = await import("@/lib/stats/frozen-history");
  type FrozenHistoryFile = import("@/lib/stats/frozen-history").FrozenHistoryFile;

  const latest = await prisma.edition.findFirst({ orderBy: { asOf: "desc" } });
  if (!latest) throw new Error("판이 없다 — 수집부터.");
  const asOf = latest.asOf.toISOString().slice(0, 10);

  const out: FrozenHistoryFile = { generatedAt: new Date().toISOString(), until: FROZEN_UNTIL, regions: {} };
  const rows: string[] = [];
  for (const region of REGIONS) {
    const histories = await loadRegionHistories(prisma, region, latest.asOf);
    const fact = buildRegionSnapshot(region, histories, asOf);
    const todayLeader = fact.leader?.name ?? null;
    const points = fact.history
      .filter((p) => p.ym < FROZEN_UNTIL)
      .map((p) => ({ ym: p.ym, priceManwon: p.priceManwon, leader: p.priceManwon === null ? null : (p.leaderName ?? todayLeader) }));
    out.regions[region.slug] = points;
    const filled = points.filter((p) => p.priceManwon !== null);
    rows.push(`${region.slug.padEnd(14)} ${filled[0]?.ym ?? "-     "}  ${String(filled.length).padStart(3)}달`);
  }

  console.log(`판 ${latest.number} · ${asOf} 기준\n${rows.join("\n")}`);
  const empty = Object.values(out.regions).every((ps) => ps.every((p) => p.priceManwon === null));
  if (empty) throw new Error("2015년 전 값이 하나도 없다 — 이 DB엔 옛 실거래가 없는 것 같다. 파일을 쓰지 않음.");
  if (!dryRun) {
    writeFileSync(OUT, JSON.stringify(out) + "\n");
    console.log(`→ ${OUT}`);
  }
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
