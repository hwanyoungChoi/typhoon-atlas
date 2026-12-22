import { allStorms } from "../data/seo-index";
import { displayStormName } from "../data/typhoon-names-ko";

export function GET() {
  return Response.json(
    allStorms
      .map(({ id, y, b, n, no }) => ({
        id,
        year: y,
        basin: b,
        number: no,
        name: n,
        title: displayStormName({ basin: b, name: n }),
      }))
      .sort((a, b) => b.year - a.year),
    { headers: { "Cache-Control": "public, max-age=3600" } },
  );
}
