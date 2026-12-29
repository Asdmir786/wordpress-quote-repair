import { test, expect } from "@playwright/test";
test("preview rotates, opens, changes size and folds with reduced motion", async ({
  page,
}) => {
  await page.goto("/quote/?box=mailers");
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible();
  const waitForPaint = () =>
    page.waitForFunction(() => {
      const node = document.querySelector("canvas");
      return node && node.width !== 300 && node.height > 0;
    });
  await waitForPaint();
  const closed = await canvas.screenshot();
  await page.getByRole("button", { name: "Open lid" }).click();
  await expect(page.getByRole("button", { name: "Close lid" })).toBeVisible();
  const open = await canvas.screenshot();
  expect(open.equals(closed)).toBe(false);
  await page.getByRole("button", { name: "Rotate box" }).click();
  expect((await canvas.screenshot()).equals(open)).toBe(false);
  await page.getByLabel("Width").fill("180");
  await expect(page.locator(".caption")).toContainText("300 × 180 × 95 mm");
  await page.goto("/#process");
  await waitForPaint();
  const folded = await canvas.screenshot();
  await page.getByRole("button", { name: "Unfold the box" }).click();
  expect((await canvas.screenshot()).equals(folded)).toBe(false);
});
