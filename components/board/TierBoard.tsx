import Link from "next/link";
import type { CSSProperties } from "react";
import { TierEmblem } from "@/components/emblem/TierEmblem";
import { areaLabel, CHALLENGER_NAMES, type RegionDef } from "@/data/regions";
import type { RegionSnapshot } from "@/lib/stats/snapshot";
import { priceAtGeupji, TIERS, type Tier } from "@/lib/stats/tiers";
import styles from "./TierBoard.module.css";

const EOK = 10000;

/** The three columns inside every tier row (2026-11-30 사용자: 서울 | 경기·인천 | 지방). */
export const BOARD_GROUPS: readonly { id: string; name: string; sidos: readonly RegionDef["sido"][] }[] = [
  { id: "seoul", name: "서울", sidos: ["서울"] },
  { id: "metro", name: "경기·인천", sidos: ["경기", "인천"] },
  { id: "local", name: "지방", sidos: ["대전", "대구", "부산"] },
];

/**
 * The ladder as a tier list: one row per tier, split into 서울 | 경기·인천 | 지방,
 * each region a one-line chip (name and price). Rank, leader and district show on hover.
 */
export function TierBoard({ snapshots, regions }: { snapshots: RegionSnapshot[]; regions: RegionDef[] }) {
  const bySlug = new Map(regions.map((r) => [r.slug, r]));
  const ranked = snapshots.filter((s) => s.standing).sort((a, b) => a.standing!.rank - b.standing!.rank);
  const anchor = ranked[0]?.standing!.anchorManwon ?? null;

  return (
    <div className={styles.board}>
      <div className={styles.head} aria-hidden="true">
        <span />
        {BOARD_GROUPS.map((g) => (
          <span key={g.id}>{g.name}</span>
        ))}
      </div>
      <ol className={styles.rows} aria-label="티어별 대장 단지">
        {TIERS.map((tier, i) => {
          const members = ranked.filter((s) => s.standing!.tier.id === tier.id);
          return (
            <li
              key={tier.id}
              className={`${styles.row} ${members.length ? "" : styles.empty}`}
              style={{ "--c": `var(--t-${tier.id})`, "--i": i } as CSSProperties}
            >
              <div className={styles.label}>
                <TierEmblem tier={tier.id} size={40} className={styles.emblem} />
                <div>
                  <p className={styles.tierName}>{tier.name}</p>
                  <p className={styles.rule}>{rule(tier, anchor)}</p>
                </div>
              </div>
              {BOARD_GROUPS.map((g) => {
                const inGroup = members.filter((s) => g.sidos.includes(bySlug.get(s.regionSlug)!.sido));
                return (
                  <div key={g.id} className={`${styles.group} ${inGroup.length ? "" : styles.groupEmpty}`}>
                    <p className={styles.groupName}>{g.name}</p>
                    {inGroup.length > 0 && (
                      <ul className={styles.chips}>
                        {inGroup.map((s) => {
                          const region = bySlug.get(s.regionSlug)!;
                          const tip = `${s.standing!.rank}위 · ${s.leader?.name ? `${s.leader.name} · ` : ""}${areaLabel(region)}`;
                          return (
                            <li key={s.regionSlug}>
                              <Link href={`/r/${region.slug}`} className={styles.chip} aria-label={`${region.name}, ${tip}`}>
                                <span className={styles.name}>{region.name}</span>
                                <span className={styles.price}>
                                  <span className="num">{(s.rep!.priceManwon / EOK).toFixed(1)}</span>억
                                </span>
                                <span className={styles.tip} aria-hidden="true">
                                  {tip}
                                </span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** "12.5억", "20억": one decimal, a trailing .0 dropped. */
function eok(manwon: number): string {
  return `${Number((manwon / EOK).toFixed(1))}억`;
}

/** A tier's range in today's money: the bounds are 급지, so the 억 move with the Seoul anchor. */
function rule(tier: Tier, anchor: number | null): string {
  if (tier.id === "challenger") return CHALLENGER_NAMES;
  if (anchor === null) return "";
  const floor = eok(priceAtGeupji(tier.maxGeupji, anchor));
  if (tier.seats) return `${tier.seats}자리 · ${floor} 이상`;
  if (tier.id === "master") return `${floor} 이상`;
  const ceiling = eok(priceAtGeupji(TIERS[tier.level - 1].maxGeupji, anchor));
  if (tier.id === "iron") return `${ceiling} 아래`;
  return `${floor} ~ ${ceiling}`;
}
