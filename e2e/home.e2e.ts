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
