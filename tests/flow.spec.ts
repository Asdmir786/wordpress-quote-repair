import { test, expect } from "@playwright/test";
const endpoint = "/wp-json/foldform/v1/requests";
test("product configuration, back, capture, persistent stage and isolation", async ({
  page,
  browser,
}) => {
  await page.goto("/");
  await page.getByLabel("Next packaging").click();
  await page.getByLabel("Explore Mailers", { exact: true }).click();
  await page.getByText("Configure your box").click();
  await expect(page.locator("select").first()).toHaveValue("mailers");
  await page.getByLabel("Length").fill("325");
  await page.getByLabel("Width").fill("211");
  await page.getByLabel("Height").fill("82");
  await page.getByRole("button", { name: "Claret" }).click();
  await page.getByLabel("Finish").selectOption("Gold foil");
  await page.getByLabel("Quantity").fill("750");
  await page.getByLabel("Artwork reference").fill("Dawn's Box-v2.pdf");
  await page.getByText("Continue").click();
  await page.getByLabel("Your name").fill("Test Buyer");
  await page.getByLabel("Email address").fill("buyer@example.test");
  await page.getByLabel("Company").fill("A & B");
  await page
    .getByLabel("Project notes")
    .fill("Extra padding\nNew proof please");
  await page.getByText("Edit box").click();
  await page.getByLabel("Quantity").fill("825");
  await page.getByText("Continue").click();
  await page.getByRole("button", { name: "Request quote" }).click();
  await page.getByText("View received enquiry").click({ timeout: 10000 });
  await expect(page.locator("dl")).toContainText("325 × 211 × 82 mm");
  const [record] = await (await page.request.get(endpoint)).json();
  expect(record).toMatchObject({
    product: "Mailers",
    length: 325,
    width: 211,
    height: 82,
    quantity: 825,
    colour: "Claret",
    finish: "Gold foil",
    artwork: "Dawn's Box-v2.pdf",
    notes: "Extra padding\nNew proof please",
    name: "Test Buyer",
    company: "A & B",
    email: "buyer@example.test",
    to: "sales@foldform.test",
  });
  await page.getByLabel("Stage").selectOption("In review");
  await expect(page.getByLabel("Stage")).toBeEnabled();
  await page.reload();
  await expect(page.getByLabel("Stage")).toHaveValue("In review");
  const other = await browser.newContext();
  expect(
    await (await other.request.get("http://127.0.0.1:4375" + endpoint)).json(),
  ).toEqual([]);
  const update = await other.request.post(
    "http://127.0.0.1:4375" + endpoint + "/" + record.id,
    { headers: { Origin: "http://127.0.0.1:4375" }, data: { stage: "Closed" } },
  );
  expect(update.status()).toBe(404);
  await other.close();
});
test("mobile general enquiry lands only in studio", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("Open navigation").click();
  await page.locator("nav").getByText("Contact").click();
  await page.getByLabel("Your name").fill("Test Visitor");
  await page.getByLabel("Email address").fill("visitor@example.test");
  await page.getByLabel("Message").fill("Can we review paper stocks?");
  await page.getByRole("button", { name: "Send message" }).click();
  await page.getByText("View received enquiry").click({ timeout: 10000 });
  await expect(page.locator("dl")).toContainText("studio@foldform.test");
  await page.getByText("Sales (0)").click();
  await expect(page.getByText("No enquiries here yet.")).toBeVisible();
  await page.getByText("Studio (1)").click();
  await page
    .locator(".queue button")
    .filter({ hasText: "Test Visitor" })
    .click();
  await expect(page.locator("dl")).toContainText("Can we review paper stocks?");
});
test("invalid quote is rejected and no record saved", async ({ request }) => {
  const bad = await request.post(endpoint, {
    headers: { Origin: "http://127.0.0.1:4375" },
    data: {
      kind: "Quote",
      name: "Buyer",
      email: "test@example.test",
      product: "Mailers",
      finish: "Gloss",
      colour: "Claret",
      length: 325,
      width: 200,
      height: 100,
      quantity: 3,
    },
  });
  expect(bad.status()).toBe(422);
  expect(await (await request.get(endpoint)).json()).toEqual([]);
});
test("phone and desktop routes render without overflow", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const path of [
    "/",
    "/materials/",
    "/rigid-boxes/",
    "/mailers/",
    "/cartons/",
    "/about/",
    "/quote/",
    "/contact/",
    "/desk/",
  ]) {
    const r = await page.goto(path);
    expect(r?.status()).toBe(200);
    await page.locator("h1").waitFor();
    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 860 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        path + " at " + width,
      ).toBeLessThanOrEqual(width);
    }
  }
  expect(errors).toEqual([]);
});
