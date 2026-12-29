import { test, expect } from "@playwright/test";
test("the opening advances and rewinds on scroll and can be paused", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Pause slideshow" }).click();
  await expect(
    page.getByRole("button", { name: "Play slideshow" }),
  ).toBeVisible();
  for (const [top, name] of [
    [500, "Explore Mailers"],
    [890, "Explore Folding cartons"],
    [0, "Explore Rigid boxes"],
  ] as const) {
    await page.evaluate(
      (y) => window.scrollTo({ top: y, behavior: "instant" }),
      top,
    );
    await expect(page.getByLabel(name, { exact: true })).toBeVisible();
    expect(
      await page
        .locator(".hero")
        .evaluate((n) => n.getBoundingClientRect().top),
    ).toBe(0);
  }
});
test("Sola material and packaging carry through to the quote", async ({
  page,
}) => {
  await page.goto("/#sola");
  await page.getByText("Adapt this box").click();
  await expect(page.getByLabel("Finish")).toHaveValue("Gold foil");
  await expect(page.locator("select").first()).toHaveValue("rigid-boxes");
});
test("automatic playback switches product and copy", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "the post.",
    { timeout: 13000 },
  );
  await expect(
    page.getByLabel("Explore Mailers", { exact: true }),
  ).toBeVisible();
});
