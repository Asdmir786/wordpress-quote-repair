import { expect, test } from "@playwright/test";

test("light, dark and quote routing animate in both directions and respect reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/desk/");
  await page.evaluate(() => {
    document.addEventListener("animationstart", (event) => {
      document.body.dataset.log =
        (document.body.dataset.log || "") + "," + event.animationName;
    });
  });
  async function switchTo(name: string, effect: string) {
    await page.evaluate(() => {
      delete document.body.dataset.log;
    });
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.locator("body")).toHaveAttribute(
      "data-log",
      new RegExp(effect),
    );
    if (effect.startsWith("enter-")) {
      await expect(page.locator(".fold-face")).toBeVisible();
      await expect(page.locator(".fold-face strong:visible")).toHaveText(name);
      await expect(page.locator("body")).toHaveAttribute(
        "data-log",
        /post-letter/,
      );
    }
    await expect(page.locator("html[data-shift]")).toHaveCount(0);
    await expect(page.locator(".route-fold")).toBeHidden();
  }
  await switchTo("Use dark theme", "theme-bloom");
  await expect(page.locator(".office")).toHaveClass(/night/);
  await switchTo("Use light theme", "theme-bloom");
  await expect(page.locator(".office")).not.toHaveClass(/night/);
  await page.setViewportSize({ width: 390, height: 840 });
  await switchTo("Before", "enter-left");
  await expect(page.locator(".route-hint")).toContainText("Sales gets nothing");
  await expect(page.getByRole("link", { name: "New quote" })).toHaveAttribute(
    "href",
    "/quote/?mode=before",
  );
  await switchTo("After", "enter-right");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => {
    delete document.body.dataset.log;
  });
  await page.getByRole("button", { name: "Use dark theme" }).click();
  await page.getByRole("button", { name: "Before", exact: true }).click();
  await expect(page.locator(".office")).toHaveClass(/night/);
  await expect(page.locator(".route-hint")).toContainText("Sales gets nothing");
  await expect(page.locator("html[data-shift]")).toHaveCount(0);
  await expect(page.locator(".route-fold")).toBeHidden();
  await expect(page.locator("body")).not.toHaveAttribute(
    "data-log",
    /theme-bloom|enter-left/,
  );
});
