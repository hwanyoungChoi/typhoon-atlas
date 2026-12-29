"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { ArchiveLinks } from "./ArchiveLinks";
import { CycloneMap } from "./CycloneMap";
import { DisplayAd } from "./DisplayAd";
import { StormSearch, remember } from "./StormSearch";
import { StormSummary } from "./StormSummary";
import { intensityScale } from "../data/intensity";
import { fetchJmaLiveStorms } from "../data/jma-live";
import { basinLabels, type Basin, type Storm, type StormYear } from "../data/storms";
import { displayStormName } from "../data/typhoon-names-ko";

export function AtlasExplorer() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // Captured once: a link like /?year=2022&storm=... should seed the initial
  // selection, but must not keep re-triggering fetches once we start writing
  // the *current* selection back into the URL below (that would refetch on
  // every pick and flash the loading screen).
  const [{ requestedYear, requestedStorm }] = useState(() => ({
    requestedYear: Number(searchParams.get("year")) || null,
    requestedStorm: searchParams.get("storm"),
  }));
  const [years, setYears] = useState<number[]>([]);
  const [year, setYear] = useState<number | null>(null);
  const [stormYear, setStormYear] = useState<StormYear | null>(null);
  const [basin, setBasin] = useState<Basin>("WP");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [frame, setFrame] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [fit, setFit] = useState(0);
  const [pin, setPin] = useState<Storm | null>(null);
  const [copy, setCopy] = useState("링크 복사");
  const pending = useRef(requestedStorm);
  const [failed, setFailed] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [legendOpen, setLegendOpen] = useState(false);
  const railRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);

  // The control rail floats over the map: beside it on wide screens, across
  // the top on phones. Tell the map which edge it covers.
  const coveredInset = useCallback(() => {
    const rail = railRef.current?.getBoundingClientRect();
    const none = { top: 0, right: 0, bottom: 0, left: 0 };
    const workspace = workspaceRef.current?.getBoundingClientRect();
    if (!rail || !workspace) return none;
    return rail.width > window.innerWidth * 0.6
      ? { ...none, top: Math.max(0, rail.bottom - workspace.top) }
      : { ...none, left: Math.max(0, rail.right - workspace.left) };
  }, []);

  useEffect(() => {
    fetch("/data/years/index.json", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { years: number[] }) => {
        setYears(data.years);
        setYear(
          requestedYear && data.years.includes(requestedYear)
            ? requestedYear
            : (data.years[0] ?? null),
        );
      })
      .catch(() => setFailed(true));
  }, [requestedYear]);

  useEffect(() => {
    if (!year) return;
    let cancelled = false;
    setStormYear(null);
    fetch(`/data/years/${year}.json`, { cache: "no-store" })
      .then((response) => response.json())
      .then(async (data: StormYear) => {
        const live =
          year === new Date().getFullYear() ? await fetchJmaLiveStorms(year).catch(() => []) : [];
        const liveNumbers = new Set(live.map((storm) => storm.number));
        const storms = orderStorms([
          ...live,
          ...data.storms.filter((storm) => !liveNumbers.has(storm.number)),
        ]);
        if (cancelled) return;
        const requested = pending.current
          ? storms.find((storm) => storm.id === pending.current)
          : undefined;
        const defaultBasin: Basin =
          requested?.basin ?? (storms.some((storm) => storm.basin === "WP") ? "WP" : "all");
        setStormYear({ ...data, storms });
        setBasin(defaultBasin);
        setSelectedId(
          requested?.id ??
            storms.find((storm) => defaultBasin === "all" || storm.basin === defaultBasin)?.id ??
            null,
        );
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [year]);

  const availableStorms = useMemo(
    () =>
      orderStorms(
        stormYear?.storms.filter((storm) => basin === "all" || storm.basin === basin) ?? [],
      ),
    [stormYear, basin],
  );
  const selectedStorm =
    availableStorms.find((storm) => storm.id === selectedId) ?? availableStorms[0] ?? null;

  useEffect(() => {
    if (selectedStorm) remember(selectedStorm, displayStormName(selectedStorm));
  }, [selectedStorm]);
  const last = selectedStorm ? defaultPoint(selectedStorm) : 0;
  const activePoint = frame ?? last;
  const comparison =
    pin && pin.id !== selectedStorm?.id && selectedStorm?.status === "archived" ? pin : null;
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (activePoint + 1 >= last) {
        setPlaying(false);
        setFrame(null);
      } else setFrame(activePoint + 1);
    }, 220);
    return () => clearTimeout(timer);
  }, [playing, activePoint, last]);
  useEffect(() => {
    if (copy === "링크 복사") return;
    const timer = setTimeout(() => setCopy("링크 복사"), 2000);
    return () => clearTimeout(timer);
  }, [copy]);
  function resetPlayback() {
    setPlaying(false);
    setFrame(null);
    setCopy("링크 복사");
    setFit(0);
  }
  function choose(row: { year: number; id: string; basin: Storm["basin"] }) {
    resetPlayback();
    pending.current = row.id;
    setYear(row.year);
    setBasin(row.basin);
    setSelectedId(row.id);
  }
  async function nearest() {
    try {
      const response = await fetch("/storm-search");
      const rows: Storm[] = await response.json();
      const closest = rows
        .filter((row) => row.year !== year && (basin === "all" || row.basin === basin))
        .sort((a, b) => Math.abs(a.year - Number(year)) - Math.abs(b.year - Number(year)))[0];
      if (closest) choose(closest);
      else setBasin("all");
    } catch {
      setFailed(true);
    }
  }
  // Keep the URL in sync with the current selection so it's always
  // shareable, not just when someone arrived via a ?year=&storm= link.
  useEffect(() => {
    if (year === null || stormYear?.year !== year) return;
    const params = new URLSearchParams();
    params.set("year", String(year));
    if (selectedStorm) params.set("storm", selectedStorm.id);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, year, stormYear, selectedStorm]);

  function selectStorm(storm: Storm) {
    setSelectedId(storm.id);
    resetPlayback();
  }
  function selectBasin(nextBasin: Basin) {
    resetPlayback();
    setBasin(nextBasin);
    const nextStorm = stormYear?.storms.find(
      (storm) => nextBasin === "all" || storm.basin === nextBasin,
    );
    setSelectedId(nextStorm?.id ?? null);
  }

  if (failed)
    return (
      <main className="loading-screen">
        기록을 불러오지 못했습니다.<button onClick={() => location.reload()}>다시 시도</button>
      </main>
    );
  if (!stormYear || year === null || stormYear.year !== year)
    return (
      <main className="loading-screen">
        <h1>태풍 경로 · 과거 태풍 경로 지도</h1>
        <strong>Typhoon Atlas</strong>
        <span>태풍 기록을 불러오는 중입니다…</span>
        <ArchiveLinks />
      </main>
    );
  return (
    <main className={`app-shell ${selectedStorm ? "has-map-ad" : ""}`}>
      <div className="map-workspace" ref={workspaceRef}>
        <section className="map-area">
          {selectedStorm ? (
            <CycloneMap
              comparison={comparison}
              fit={fit}
              storm={selectedStorm}
              activePoint={activePoint}
              coveredInset={coveredInset}
            />
          ) : (
            <div className="map-empty">
              <p>
                {year}년 {basinLabels[basin]} 기록이 없습니다.
              </p>
              <span>
                해당 시즌이 아직 시작되지 않았거나, 이 해역·연도 조합에 관측된 태풍이 없습니다.
              </span>
              <button className="nearest" onClick={nearest}>
                가장 가까운 연도 보기
              </button>
            </div>
          )}
        </section>
        <div className="left-rail" ref={railRef}>
          <aside className={`sidebar ${filtersOpen ? "is-open" : ""}`}>
            <header className="brand">
              <span className="brand-mark" aria-hidden="true" />
              <h1>
                <span className="brand-title">Typhoon Atlas</span>
                {selectedStorm && !filtersOpen && (
                  <span className="compact-storm">
                    {selectedStorm.year}년 {selectedStorm.number} {displayStormName(selectedStorm)}
                  </span>
                )}
                <small>태풍 경로 · 과거 태풍 경로 지도</small>
              </h1>
              <button
                className={`panel-toggle filter-toggle ${filtersOpen ? "is-open" : ""}`}
                type="button"
                aria-label={filtersOpen ? "태풍 찾기 닫기" : "태풍 찾기 열기"}
                title={filtersOpen ? "닫기" : "태풍 찾기"}
                aria-expanded={filtersOpen}
                onClick={() => setFiltersOpen((open) => !open)}
              >
                <b aria-hidden="true" />
              </button>
            </header>
            {filtersOpen && (
              <StormSearch choose={choose} compare={pin?.id === selectedStorm?.id && !!pin} />
            )}
            <div className="filter-content" inert={!filtersOpen}>
              <div className="filter-row">
                <label>
                  <span>연도</span>
                  <select
                    value={year}
                    onChange={(event) => {
                      resetPlayback();
                      pending.current = null;
                      setYear(Number(event.target.value));
                    }}
                  >
                    {years.map((item) => (
                      <option key={item} value={item}>
                        {item}년
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>해역</span>
                  <select
                    value={basin}
                    onChange={(event) => selectBasin(event.target.value as Basin)}
                  >
                    {Object.entries(basinLabels).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label.split(" · ")[0]}
                      </option>
                    ))}
                  </select>
                </label>
                {selectedStorm && (
                  <label className="storm-selector">
                    <span>태풍</span>
                    <select
                      value={selectedStorm.id}
                      onChange={(event) => {
                        const storm = availableStorms.find(
                          (item) => item.id === event.target.value,
                        );
                        if (storm) selectStorm(storm);
                      }}
                    >
                      {availableStorms.map((storm) => (
                        <option key={storm.id} value={storm.id}>
                          {storm.status === "active" ? "현재 · " : ""}
                          {storm.number} {displayStormName(storm)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            </div>
            {selectedStorm && <StormSummary storm={selectedStorm} />}
            {selectedStorm && (
              <>
                <div className="map-tools">
                  {selectedStorm.status === "archived" && last > 0 && (
                    <button
                      onClick={() => {
                        if (frame === null || frame === last) setFrame(0);
                        setPlaying(!playing);
                      }}
                    >
                      {playing ? "일시정지" : frame === null ? "▶ 재생" : "▶ 계속"}
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setFrame(null);
                      setPlaying(false);
                      setFit((v) => v + 1);
                    }}
                  >
                    전체 경로
                  </button>
                  {selectedStorm.status === "archived" && !pin && (
                    <button onClick={() => setPin(selectedStorm)}>비교</button>
                  )}
                  <button
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(
                          new URL(
                            `?year=${year}&storm=${encodeURIComponent(selectedStorm.id)}`,
                            location.href,
                          ).href,
                        );
                        setCopy("복사 완료");
                      } catch {
                        window.prompt("주소를 복사해 주세요", location.href);
                      }
                    }}
                  >
                    {copy}
                  </button>
                </div>
                {frame !== null && (
                  <div className="playback">
                    <input
                      aria-label="경로 시점"
                      type="range"
                      min={0}
                      max={last}
                      value={frame}
                      onChange={(e) => {
                        setPlaying(false);
                        setFrame(+e.target.value);
                      }}
                    />
                    {selectedStorm.track[frame]?.time}
                  </div>
                )}
              </>
            )}
            {pin && (
              <button className="pin" onClick={() => setPin(null)}>
                {pin.year} {displayStormName(pin)} ·{" "}
                {comparison ? "보라색 경로" : "비교할 과거 태풍을 선택하세요"} ×
              </button>
            )}
            <div className="rail-foot">
              <ArchiveLinks />
              <p>
                데이터: 일본 기상청 방재정보 · JMA RSMC Tokyo · NOAA NHC{" "}
                <a href="/privacy">개인정보처리방침</a>
              </p>
            </div>
          </aside>
          {selectedStorm && (
            <div className={`legend ${legendOpen ? "is-open" : ""}`}>
              <button
                type="button"
                className="legend-head"
                aria-expanded={legendOpen}
                onClick={() => setLegendOpen((open) => !open)}
              >
                <span>ⓘ 범례</span>
                <b aria-hidden="true" />
              </button>
              <div className="legend-body">
                <ul className="legend-lines">
                  <li>
                    <span className="line-swatch" />
                    관측·분석 경로 (색은 강도)
                  </li>
                  {selectedStorm.status === "active" && (
                    <li>
                      <span className="forecast-swatch" />
                      예보 경로
                    </li>
                  )}
                  {selectedStorm.status === "active" && (
                    <li>
                      <span className="wind-range-swatch" />
                      강풍 경계
                    </li>
                  )}
                  {selectedStorm.status === "active" && (
                    <li>
                      <span className="probability-range-swatch" />
                      70% 확률 원
                    </li>
                  )}
                  <li>
                    <span className="dot-swatch" />
                    선택 시점
                  </li>
                  <li>
                    <svg
                      className="end-swatch"
                      width="14"
                      height="14"
                      viewBox="0 0 14 14"
                      aria-hidden="true"
                    >
                      <line x1="2" y1="2" x2="12" y2="12" />
                      <line x1="2" y1="12" x2="12" y2="2" />
                    </svg>
                    소멸 지점
                  </li>
                </ul>
                <h3>태풍 강도 (10분 평균 풍속)</h3>
                <ul className="legend-intensity">
                  {intensityScale.map((item) => (
                    <li key={item.cls}>
                      <span className={`chip ${item.cls}`}>{item.label}</span>
                      <small>{item.range}</small>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
      {selectedStorm && <MapContext storm={selectedStorm} />}
    </main>
  );
}

function MapContext({ storm }: { storm: Storm }) {
  const observed = storm.track.filter((point) => point.kind !== "forecast").length;
  const name = displayStormName(storm);
  const source = storm.basin === "WP" ? "일본 기상청" : "미국 NOAA NHC";
  return (
    <section className="map-context" aria-label="선택한 태풍 경로 기록">
      <div className="map-context-copy">
        <h2>
          {storm.year}년 {storm.number} {name} 경로
        </h2>
        <p>
          {storm.status === "active"
            ? `${source} 분석 경로와 향후 예보 지점을 지도에서 확인할 수 있습니다.`
            : `${source} 자료의 경로 지점 ${observed}개를 지도에 표시합니다.`}{" "}
          <a href={`/typhoon/${storm.year}`}>{storm.year}년 전체 기록 보기 →</a>
        </p>
      </div>
      <DisplayAd placement="map" />
    </section>
  );
}

function defaultPoint(storm: Storm) {
  const firstForecast = storm.track.findIndex((point) => point.kind === "forecast");
  return firstForecast > 0 ? firstForecast - 1 : storm.track.length - 1;
}

function orderStorms(storms: Storm[]) {
  return [...storms].sort(
    (a, b) => Number(b.number.replace(/\D/g, "")) - Number(a.number.replace(/\D/g, "")),
  );
}
