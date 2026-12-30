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
  const print = page.getByRole("button", { name: "Sample print" });
  await print.click();
  await expect(print).toHaveAttribute("aria-pressed", "false");
  await expect
    .poll(async () => (await canvas.screenshot()).equals(closed))
    .toBe(false);
  await print.click();
  const lid = page.getByRole("slider", { name: "Lid position" });
  await lid.press("ArrowRight");
  await expect(lid).toHaveAttribute("aria-valuetext", "1% open");
  await lid.press("Home");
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
  await expect(
    page.getByRole("button", { name: "Open the box" }),
  ).toHaveAttribute("aria-pressed", "true");
  const folded = await canvas.screenshot();
  await page.getByRole("button", { name: "Unfold the box" }).click();
  expect((await canvas.screenshot()).equals(folded)).toBe(false);
  const flat = await canvas.screenshot();
  await page.getByRole("button", { name: "Fold the box · Closed" }).click();
  await expect
    .poll(async () => (await canvas.screenshot()).equals(flat))
    .toBe(false);
});
