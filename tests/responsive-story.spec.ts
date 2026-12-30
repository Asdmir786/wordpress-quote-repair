import { expect, test } from "@playwright/test";

const sizes = [
  [320, 480],
  [320, 568],
  [360, 640],
  [375, 667],
  [390, 844],
  [412, 915],
  [480, 320],
  [568, 320],
  [740, 360],
  [844, 390],
  [915, 412],
  [600, 800],
  [760, 700],
  [768, 1024],
  [820, 1180],
  [956, 700],
  [1024, 600],
  [1280, 679],
  [1280, 680],
  [1280, 720],
  [1366, 625],
  [1366, 768],
  [1440, 900],
  [1536, 660],
  [1920, 900],
  [1920, 1080],
  [2560, 1080],
  [2560, 1440],
  [3440, 1440],
  [3840, 2160],
];

test("a fast scroll reversal keeps the product, heading and copy on screen", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.getByRole("button", { name: "Pause slideshow" }).click();
  const frames = await page.evaluate(async () => {
    const hero = document.querySelector(".hero")!;
    await Promise.all(
      [...hero.querySelectorAll("img")].map((img) => img.decode()),
    );
    await Promise.all(hoverFreeAnimations());
    function hoverFreeAnimations() {
      return hero
        .getAnimations({ subtree: true })
        .filter((a) => a instanceof CSSAnimation)
        .map((a) => a.finished);
    }
    const distance =
      document.querySelector(".opening")!.clientHeight - hero.clientHeight;
    const frame = () =>
      new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    const opacity = (node: Element) => Number(getComputedStyle(node).opacity);
    const values: number[] = [];
    for (const fraction of [0.39, 0.81, 0.45, 0.04, 0.9, 1.1, 0.42, 0]) {
      scrollTo({ top: distance * fraction, behavior: "instant" });
      await frame();
      await frame();
      const layers = [...hero.querySelectorAll(".product-layer")];
      values.push(
        opacity(hero.querySelector(".intro h1")!),
        opacity(hero.querySelector(".intro p")!),
        opacity(hero.querySelector(".hero-image")!) *
          layers.reduce((sum, layer) => sum + opacity(layer), 0),
      );
    }
    return values;
  });
  expect(Math.min(...frames)).toBeGreaterThan(0.45);
  await expect(
    page.locator(".product-layer[aria-hidden=false] img"),
  ).toHaveAttribute("src", "/assets/main.webp");
});

test("opening responds to scroll, releases into Sola and rewinds after a resize", async ({
  page,
}) => {
  test.setTimeout(160000);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.getByRole("button", { name: "Pause slideshow" }).click();
  await page.evaluate(() => document.fonts.ready);
  const move = async (top: number) =>
    page.evaluate(async (y) => {
      scrollTo({ top: y, behavior: "instant" });
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
    }, top);
  for (const [width, height] of sizes) {
    await test.step(width + "x" + height, async () => {
      await page.setViewportSize({ width, height });
      await move(0);
      const distance = await page
        .locator(".opening")
        .evaluate((el) => el.clientHeight - el.firstElementChild!.clientHeight);
      expect(distance).toBeGreaterThan(0);
      for (const [fraction, name] of [
        [0, "Rigid boxes"],
        [0.49, "Mailers"],
        [0.84, "Folding cartons"],
      ] as const) {
        await move(distance * fraction);
        await expect(page.locator(".hero-image")).toHaveAttribute(
          "aria-label",
          "Explore " + name,
        );
        const layout = await page.evaluate(() => {
          const rect = (s: string) =>
            document.querySelector(s)!.getBoundingClientRect();
          const controls = rect(".rail"),
            intro = rect(".intro-links"),
            header = rect(".hero header"),
            box = rect(".hero-image");
          return {
            anchored: Math.abs(rect(".hero").top) < 1,
            controls:
              controls.bottom <= innerHeight + 1 &&
              controls.top >= intro.bottom - 1,
            title: rect(".intro h1").top >= header.bottom - 1,
            product: box.height > 95 && box.width > 95,
            overflow: document.documentElement.scrollWidth <= innerWidth + 1,
          };
        });
        expect.soft(layout, width + "x" + height + " " + name).toEqual({
          anchored: true,
          controls: true,
          title: true,
          product: true,
          overflow: true,
        });
      }
      await move(distance + height);
      await expect(page.locator("#sola")).toBeInViewport();
      await move(distance * 0.49);
      await expect(page.locator(".hero-image")).toHaveAttribute(
        "aria-label",
        "Explore Mailers",
      );
      await move(0);
      await expect(page.locator(".hero-image")).toHaveAttribute(
        "aria-label",
        "Explore Rigid boxes",
      );
    });
  }
});
test("a short window supports the mouse wheel and keeps manual controls under reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1366, height: 625 });
  await page.goto("/");
  await page.locator(".hero-image").waitFor();
  await page.mouse.move(650, 320);
  for (const [delta, format] of [
    [380, "Mailers"],
    [300, "Folding cartons"],
    [-680, "Rigid boxes"],
  ] as const) {
    await page.mouse.wheel(0, delta);
    await expect(page.locator(".hero-image")).toHaveAttribute(
      "aria-label",
      "Explore " + format,
    );
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".hero")).toHaveCSS("position", "static");
  await page.getByRole("button", { name: "Next packaging" }).click();
  await expect(page.locator(".hero-image")).toHaveAttribute(
    "aria-label",
    "Explore Mailers",
  );
});
