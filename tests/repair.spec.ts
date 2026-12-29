import { test, expect } from "@playwright/test";
const endpoint = "/wp-json/foldform/v1/requests";
const headers = { Origin: "http://127.0.0.1:4375" };
test("legacy mapping loses data, repair reuses immutable source and captures a second message", async ({
  page,
  browser,
}) => {
  await page.goto("/quote/");
  await page.getByRole("button", { name: "Before", exact: true }).click();
  await page.getByLabel("Length").fill("277");
  await page.getByLabel("Quantity").fill("712");
  await page.getByRole("button", { name: "Sage" }).click();
  await page.getByLabel("Finish").selectOption("Gold foil");
  await page.getByLabel("Artwork reference").fill("Sage & Stone.pdf");
  await page.getByText("Continue").click();
  await page.getByLabel("Your name").fill("Amina Shah");
  await page.getByLabel("Email address").fill("amina@example.test");
  await page.getByLabel("Company").fill("Sage & Stone");
  await page.getByRole("button", { name: "Request quote" }).click();
  await page.getByText("View received enquiry").click({ timeout: 10000 });
  await expect(page.locator(".outcome")).toContainText(
    "Studio instead of Sales",
  );
  await expect(page.locator(".outcome")).toContainText(
    "quantity, dimensions, finish and artwork",
  );
  await expect(page.locator(".outcome")).toContainText(
    "Colour changed from Sage to Clementine.",
  );
  const submitted = page.getByRole("region", { name: "Customer submitted" });
  const sales = page.getByRole("region", { name: "Sales inbox" });
  await expect(submitted).toContainText("712");
  await expect(sales).toContainText("No quote received");
  await expect(sales).not.toContainText("712");
  await page.getByText("Check the message sent to Studio").click();
  await expect(page.locator(".proof-head")).toBeVisible();
  await expect(
    page.locator(".proof-row").filter({ hasText: "Quantity" }),
  ).toContainText("Missing");
  const rows = async () => await (await page.request.get(endpoint)).json();
  const [old] = await rows();
  expect(old).toMatchObject({
    mode: "before",
    to: "studio@foldform.test",
    colour: "Clementine",
    submitted: {
      colour: "Sage",
      length: 277,
      quantity: 712,
      artwork: "Sage & Stone.pdf",
      finish: "Gold foil",
    },
  });
  for (const key of [
    "length",
    "width",
    "height",
    "quantity",
    "artwork",
    "finish",
  ])
    expect(old).not.toHaveProperty(key);
  expect(await rows()).toHaveLength(1);
  await page.getByText("Check the message sent to Studio").click();
  await page.getByRole("button", { name: "Run after" }).click();
  await expect(page.locator(".proof-head")).toContainText("All details match");
  await expect(page.locator(".outcome")).toContainText(
    "Sales received the complete quote",
  );
  await expect(page.locator(".outcome")).toContainText("712");
  await expect(sales.locator(".quote-line strong")).toHaveText(
    await submitted.locator(".quote-line strong").allTextContents(),
  );
  await expect(sales).toContainText("Sage & Stone.pdf");
  await page
    .getByLabel("Internal note")
    .fill("Check artwork for the Sales receipt");
  const [fixed, prior] = await rows();
  expect(fixed).toMatchObject({
    ...old.submitted,
    mode: "after",
    to: "sales@foldform.test",
    intake: old.intake,
  });
  expect(prior).toEqual(old);
  expect(fixed.reference).not.toBe(old.reference);
  await page.getByRole("button", { name: "Before", exact: true }).click();
  await expect(page.locator(".ref")).toHaveText(old.reference);
  await expect(sales).toContainText("No quote received");
  await expect(submitted).toContainText("Sage & Stone.pdf");
  await expect(page.getByLabel("Internal note")).toHaveValue("");
  await page.getByRole("button", { name: "After", exact: true }).click();
  await expect(page.locator(".ref")).toHaveText(fixed.reference);
  await expect(page.getByLabel("Internal note")).toHaveValue(
    "Check artwork for the Sales receipt",
  );
  await page.reload();
  await page.getByText("Compare both receipts field by field").click();
  await expect(page.locator(".proof-head")).toBeVisible();
  await expect(page.locator(".proof-head")).toContainText(old.reference);
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 880 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if (width !== 320)
      await page.screenshot({ path: ".review/proof" + width + ".png" });
  }
  await page
    .getByRole("button", { name: "All enquiries", exact: true })
    .click();
  await page.getByRole("button", { name: "Inspect misrouted quote" }).click();
  await expect(sales).toContainText("No quote received");
  const other = await browser.newContext();
  expect(
    (
      await other.request.post(
        headers.Origin + endpoint + "/" + old.id + "/replay",
        { headers, data: {} },
      )
    ).status(),
  ).toBe(404);
  await other.close();
  const repeat = await page.request.post(endpoint + "/" + old.id + "/replay", {
    headers,
    data: { quantity: 400 },
  });
  expect((await repeat.json()).reference).toBe(fixed.reference);
  expect(await rows()).toHaveLength(2);
});
test("after-first replay, untouched general route and server validation", async ({
  request,
}) => {
  const data = {
    kind: "Quote",
    product: "Mailers",
    name: "A",
    company: "Test",
    email: "buyer@example.test",
    length: 200,
    width: 130,
    height: 100,
    quantity: 230,
    finish: "Matte",
    colour: "Sage",
  };
  expect(
    (
      await request.post(endpoint, {
        headers,
        data: { ...data, mode: "before", quantity: -1 },
      })
    ).status(),
  ).toBe(422);
  expect(
    (
      await request.post(endpoint, {
        headers,
        data: { ...data, mode: "other" },
      })
    ).status(),
  ).toBe(422);
  await request.post(endpoint, { headers, data });
  const rows = async () => await (await request.get(endpoint)).json();
  const [after] = await rows();
  expect(after.mode).toBe("after");
  await request.post(endpoint + "/" + after.id + "/replay", {
    headers,
    data: { name: "Changed", to: "sales@foldform.test" },
  });
  const [before] = await rows();
  expect(before).toMatchObject({
    mode: "before",
    name: "A",
    to: "studio@foldform.test",
    submitted: after.submitted,
  });
  await request.post(endpoint, {
    headers,
    data: { ...data, kind: "General", mode: "before", notes: "Paper question" },
  });
  const [general] = await rows();
  expect(general.to).toBe("studio@foldform.test");
  expect(general).not.toHaveProperty("intake");
  expect(
    (
      await request.post(endpoint + "/" + general.id + "/replay", {
        headers,
        data: {},
      })
    ).status(),
  ).toBe(404);
});
