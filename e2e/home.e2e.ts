import { expect, test } from "@playwright/test";

test("지도 화면이 뜬다", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("canvas.maplibregl-canvas")).toBeVisible();
});

test("선택한 태풍의 요약과 경로 출처가 보인다", async ({ page }) => {
  await page.goto("/?year=2019&storm=JMA-1929-2019");
  const summary = page.getByRole("region", { name: "선택한 태풍 요약" });
  await expect(summary).toContainText("29호 판폰");
  await expect(summary).toContainText("970");
  await expect(summary).toContainText("베스트트랙");
});

test("연도 없이 검색하고 경로를 재생한 뒤 다른 태풍과 비교한다", async ({ page }) => {
  await page.goto("/?year=2019&storm=JMA-1929-2019");
  await page.getByText("태풍 이름으로 검색").click();
  await page.getByRole("searchbox").fill("매미");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /2003년.*매미/ })
    .click();
  await expect(page).toHaveURL(/year=2003&storm=JMA/);
  await page.getByText("▶ 재생").click();
  await expect(page.getByRole("slider")).toBeVisible();
  await page.getByText("전체 경로", { exact: true }).click();
  await expect(page.getByRole("slider")).toHaveCount(0);
  await page.getByText("비교", { exact: true }).click();
  await page.getByText("비교할 태풍 찾기").click();
  await page.getByRole("searchbox").fill("hinnamnor");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /2022년/ })
    .click();
  await expect(page.getByText(/매미.*보라색 경로/)).toBeVisible();
  await expect(page).toHaveURL(/year=2022&storm=JMA/);
  await expect(page.locator('polyline[stroke="#d5a2ff"]')).toHaveCount(1);
});

test("지도 광고는 지도 조작 영역 아래에 표시된다", async ({ page }) => {
  await page.goto("/?year=2019&storm=JMA-1929-2019");
  const map = page.locator(".map-workspace");
  const context = page.getByRole("region", { name: "선택한 태풍 경로 기록" });
  const ad = context.getByRole("complementary", { name: "광고" });
  await expect(context).toContainText("판폰");
  await expect(ad).toBeVisible();
  const mapBounds = await map.boundingBox();
  const adBounds = await ad.boundingBox();
  expect(mapBounds).not.toBeNull();
  expect(adBounds).not.toBeNull();
  expect(adBounds!.y).toBeGreaterThanOrEqual(mapBounds!.y + mapBounds!.height);
  await ad.scrollIntoViewIfNeeded();
  await expect(ad).toBeInViewport();
});

test("모바일에서 태풍 찾기를 닫으면 지도 위에 한 줄만 남는다", async ({ page }) => {
  await page.goto("/?year=2019&storm=JMA-1929-2019");
  const summary = page.getByRole("region", { name: "선택한 태풍 요약" });
  await expect(summary).toBeVisible();
  await page.getByRole("button", { name: "태풍 찾기 닫기" }).click();
  await expect(summary).toBeHidden();
  await expect(page.getByText("▶ 재생")).toBeHidden();
  await expect(page.locator(".compact-storm")).toContainText("판폰");
  await expect(page.locator(".map-context")).not.toBeInViewport();
  const rail = page.locator(".left-rail");
  expect((await rail.boundingBox())!.height).toBeLessThanOrEqual(52);
  await page.getByRole("button", { name: /범례/ }).click();
  await expect(page.locator(".legend-body")).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "태풍 찾기 열기" }).click();
  await expect(summary).toBeVisible();
  await expect(page.getByText("▶ 재생")).toBeVisible();
});
