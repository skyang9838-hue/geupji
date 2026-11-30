"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { TierEmblem } from "@/components/emblem/TierEmblem";
import type { TierId } from "@/lib/stats/tiers";
import type { MapJump, MapLegendItem, MapRegion } from "./types";
import styles from "./MapView.module.css";

// Leaflet은 window가 있어야 돌아서 서버에서 그리지 않는다.
const RegionMap = dynamic(() => import("./RegionMap"), {
  ssr: false,
  loading: () => <div className={styles.loading}>지도를 불러오는 중…</div>,
});

export function MapView({ regions, jumps, legend }: { regions: MapRegion[]; jumps: MapJump[]; legend: MapLegendItem[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [jump, setJump] = useState<{ key: string; n: number }>({ key: jumps[0].key, n: 0 });

  const [legendHover, setLegendHover] = useState<TierId | null>(null);
  const [legendPinned, setLegendPinned] = useState<TierId | null>(null);

  const [flyTo, setFlyTo] = useState<{ slug: string | null; n: number }>({ slug: null, n: 0 });

  const shown = regions.find((r) => r.slug === (hovered ?? selected)) ?? null;
  // 범례를 가리키거나 고정했으면 그 티어, 아니면 가리키거나 고른 지역의 티어를 밝힌다. 아무것도 없으면 기본 지도
  const byLegend = legendHover ?? legendPinned;
  const focusTier = byLegend ?? shown?.tier ?? null;
  const sameTier = focusTier
    ? regions.filter((r) => r.tier === focusTier).sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999))
    : [];
  const focusName = focusTier ? legend.find((l) => l.tier === focusTier)?.name : null;
  const pick = (slug: string) => {
    setHovered(null); // 폰 탭은 mouseout 없이 hover를 남긴다 → 카드가 옛 지역에 붙어 있지 않게
    setSelected(slug);
    setLegendPinned(null);
    setFlyTo((p) => ({ slug, n: p.n + 1 }));
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.mapCol}>
        <div className={styles.jumps} role="group" aria-label="지역 바로가기">
          {jumps.map((j) => (
            <button
              key={j.key}
              type="button"
              aria-pressed={jump.key === j.key}
              onClick={() => setJump((p) => ({ key: j.key, n: p.n + 1 }))}
            >
              {j.label}
            </button>
          ))}
        </div>
        <div className={styles.map}>
          <RegionMap
            regions={regions}
            jumps={jumps}
            jump={jump}
            selected={selected}
            flyTo={flyTo}
            focusTier={focusTier}
            onSelect={(slug) => {
              setHovered(null); // 폰 탭은 mouseout이 없어 hover가 남는다 → 빈 곳을 눌러도 안 풀리던 것
              setSelected(slug);
              setLegendPinned(null);
            }}
            onHover={setHovered}
          />
        </div>
        <section className={styles.legendWrap} aria-labelledby="legend-title">
          <h2 id="legend-title" className={styles.legendTitle}>
            범례 <span>티어를 가리키거나 누르면 그 티어만 밝아져요</span>
          </h2>
          <ul className={styles.legend}>
            {legend.map((item) => (
              <li key={item.tier}>
                <button
                  type="button"
                  className={styles.legendItem}
                  aria-pressed={legendPinned === item.tier}
                  data-on={focusTier === item.tier ? "" : undefined}
                  style={{ "--c": item.color, "--t": `var(--t-${item.tier})` } as CSSProperties}
                  // 마우스만 '가리키기'로 친다. 폰 탭은 아래 onClick이 고정/해제한다 (탭 뒤 남는 hover·focus로 지도가 흐린 채 남지 않게)
                  onPointerEnter={(e) => e.pointerType === "mouse" && setLegendHover(item.tier)}
                  onPointerLeave={() => setLegendHover(null)}
                  onClick={() => {
                    setSelected(null);
                    setLegendPinned((p) => (p === item.tier ? null : item.tier));
                  }}
                >
                  <span className={styles.swatch} aria-hidden />
                  <TierEmblem tier={item.tier} size={22} />
                  <span className={styles.legendName}>{item.name}</span>
                  <span className={`${styles.legendCount} num`}>{item.count}곳</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <aside className={styles.side} aria-live="polite">
        {!byLegend && (
          <div className={styles.card}>
            {shown ? (
              <RegionCard region={shown} />
            ) : (
              <p className={styles.hint}>지역을 가리키면 같은 티어가 밝아지고, 누르면 고정돼요. 범례를 눌러도 돼요.</p>
            )}
          </div>
        )}
        {focusTier && (
          <div className={styles.tierList} style={{ "--t": `var(--t-${focusTier})` } as CSSProperties}>
            <p className={styles.tierListHead}>
              <TierEmblem tier={focusTier} size={24} />
              <span>
                {focusName} <span className="num">{sameTier.length}</span>곳
              </span>
            </p>
            <ol className={styles.tierRows}>
              {sameTier.map((r) => (
                <li key={r.slug}>
                  <button
                    type="button"
                    className={styles.tierRow}
                    aria-current={r.slug === shown?.slug ? "true" : undefined}
                    onClick={() => pick(r.slug)}
                  >
                    <span className={`${styles.tierRowRank} num`}>{r.rank}</span>
                    <span className={styles.tierRowName}>{r.name}</span>
                    <span className={`${styles.tierRowGeupji} num`}>{r.geupji}</span>
                    <span className={styles.tierRowPrice}>
                      <span className="num">{r.priceEok}</span>억
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        )}
      </aside>
    </div>
  );
}

function RegionCard({ region }: { region: MapRegion }) {
  return (
    <div
      className={styles.cardBody}
      style={{ "--c": region.tier ? `var(--t-${region.tier})` : "var(--text-3)" } as CSSProperties}
    >
      <div className={styles.cardHead}>
        {region.tier && <TierEmblem tier={region.tier} size={64} />}
        <div>
          <p className={styles.area}>{region.area}</p>
          <h2 className={styles.name}>{region.name}</h2>
        </div>
      </div>
      {region.tier ? (
        <>
          <p className={styles.tier}>
            <span className={styles.tierName}>{region.tierLabel}</span>
            <span className="num">{region.geupji}</span>
          </p>
          <dl className={styles.facts}>
            <div>
              <dt>순위</dt>
              <dd className="num">{region.rank}위</dd>
            </div>
            <div>
              <dt>84㎡ 대표가</dt>
              <dd>
                <span className="num">{region.priceEok}</span>억
              </dd>
            </div>
            <div className={styles.wide}>
              <dt>대장 단지</dt>
              <dd>{region.leaderName ?? "—"}</dd>
            </div>
          </dl>
        </>
      ) : (
        <p className={styles.tier}>오늘 판에 대표가가 없어 티어가 없어요.</p>
      )}
      <Link href={`/r/${region.slug}`} className={styles.link}>
        단지 페이지 보기 →
      </Link>
    </div>
  );
}
