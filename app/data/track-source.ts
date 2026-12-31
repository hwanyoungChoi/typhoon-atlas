import { env } from "cloudflare:workers";
import { headers } from "next/headers";

import type { Storm, StormYear } from "./storms";
import type { TrackLine } from "../components/TrackMap";

// Read static data directly. Fetching the Worker's own public host can fail in production.
export async function loadYear(year: number): Promise<StormYear | null> {
  const path = `/data/years/${year}.json`;
  const response =
    process.env.NODE_ENV === "development"
      ? await fetch(
          `http://localhost:${new URL("http://" + (await headers()).get("host")).port}${path}`,
        )
      : await env.ASSETS.fetch(`https://typhoon.conychoi.dev${path}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Storm data ${year}: HTTP ${response.status}`);
  return (await response.json()) as StormYear;
}

export async function loadStormTrack(year: number, id: string): Promise<Storm | null> {
  return (await loadYear(year))?.storms.find((storm) => storm.id === id) ?? null;
}

/** The observed part of a track, trimmed to what the still maps draw. */
export function toTrackLine(storm: Storm): TrackLine {
  return {
    id: storm.id,
    points: storm.track
      .filter((point) => point.kind !== "forecast")
      .map((point) => [point.lng, point.lat, point.wind]),
  };
}
