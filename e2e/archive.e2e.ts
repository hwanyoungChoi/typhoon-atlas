import { expect, test } from "@playwright/test";

test("연도 페이지에 그해 경로 지도가 있다", async ({ page }) => {
  await page.goto("/typhoon/2022");
  await expect(page.locator(".track-map canvas")).toBeVisible();
  await expect(page.locator(".track-map figcaption")).toContainText("북서태평양 태풍");
});

test("한반도 접근 페이지에 최근접 지점 지도가 있다", async ({ page }) => {
  await page.goto("/korea");
  await expect(page.locator(".track-map canvas")).toBeVisible();
  await expect(page.locator(".track-map figcaption")).toContainText("가장 가까이 왔던 지점");
});

test("기록과 지도에 광고를 표시하고 개인정보 페이지는 제외한다", async ({ page }) => {
  await page.goto("/guide");
  await expect(page.getByRole("complementary", { name: "광고" })).toBeVisible();
  await page.goto("/privacy");
  await expect(page.getByRole("complementary", { name: "광고" })).toHaveCount(0);
  await page.goto("/");
  await expect(page.getByRole("complementary", { name: "광고" })).toHaveCount(1);
});

test("매미 상세 HTML에 관측표와 경로 설명이 포함된다", async ({ request }) => {
  const response = await request.get("/typhoon/2003/wp-14-maemi");
  expect(response.ok()).toBeTruthy();
  const html = await response.text();
  expect(html.match(/<tbody>[\s\S]*?<\/tbody>/)?.[0].match(/<tr>/g)).toHaveLength(62);
  expect(html).toContain("관측 경로 전체 기록");
  expect(html).toContain("중심 위치 62개");
});
