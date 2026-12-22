import { useRef, useState } from "react";

import { basinLabels, type Storm } from "../data/storms";

type Entry = Pick<Storm, "year" | "basin" | "number" | "id" | "name"> & { title: string };
const key = "atlas-recent";
function recent(): Entry[] {
  try {
    const rows = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(rows) ? rows.filter((row) => row?.id && row.year) : [];
  } catch {
    return [];
  }
}
export function remember(storm: Storm, title: string) {
  const { year, basin, number, id, name } = storm;
  try {
    localStorage.setItem(
      key,
      JSON.stringify(
        [
          { year, basin, number, id, name, title },
          ...recent().filter((row) => row.id !== id),
        ].slice(0, 5),
      ),
    );
  } catch {
    /* Storage is optional. */
  }
}
function normalize(value: string) {
  return value.toLowerCase().replace(/[\s-]/g, "");
}
export function StormSearch({
  choose,
  compare = false,
}: {
  choose: (row: Entry) => void;
  compare?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [rows, setRows] = useState<Entry[] | null>(null);
  const [history, setHistory] = useState<Entry[]>([]);
  const [query, setQuery] = useState("");
  const [failed, setFailed] = useState(false);
  async function open() {
    setQuery("");
    setHistory(recent());
    dialog.current?.showModal();
    if (rows) return;
    setFailed(false);
    try {
      const response = await fetch("/storm-search");
      if (!response.ok) throw Error();
      setRows(await response.json());
    } catch {
      setFailed(true);
    }
  }
  const term = normalize(query);
  const matches = term
    ? rows?.filter((row) =>
        normalize([row.year, row.title, row.name, row.number].join(" ")).includes(term),
      )
    : history;
  return (
    <>
      <button type="button" className="find-storm" onClick={open}>
        <svg
          width="17"
          height="17"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <circle cx="8" cy="8" r="6" />
          <path d="M12 12l6 6" />
        </svg>
        {compare ? "비교할 태풍 찾기" : "태풍 이름으로 검색"}
      </button>
      <dialog className="storm-search" ref={dialog} aria-label="태풍 검색">
        <div>
          <input
            type="search"
            autoFocus
            aria-label="태풍 이름"
            placeholder="매미, Hinnamnor, 2003…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" onClick={() => dialog.current?.close()}>
            닫기
          </button>
        </div>
        <p role="status">
          {!term
            ? "최근 조회"
            : failed
              ? "검색 기록을 불러오지 못했습니다. 다시 열어 주세요."
              : !matches
                ? "불러오는 중…"
                : matches.length
                  ? `검색 결과 ${matches.length}건`
                  : "일치하는 기록이 없습니다."}
        </p>
        {!term && !history.length && <p>연도를 몰라도 한글이나 영문 이름으로 찾을 수 있어요.</p>}
        {matches?.map((row) => (
          <button
            type="button"
            key={row.id}
            onClick={() => {
              dialog.current?.close();
              choose(row);
            }}
          >
            <strong>{row.year}년</strong>
            <span>
              {row.title} {row.title !== row.name && <small>{row.name}</small>}
              <small>
                {basinLabels[row.basin]} / {row.number}
              </small>
            </span>
            →
          </button>
        ))}
      </dialog>
    </>
  );
}
