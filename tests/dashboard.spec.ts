import { test, expect } from "@playwright/test";
test("live arrivals, notes, search, history and session boundaries", async ({
  page,
  context,
  browser,
}) => {
  await page.goto("/desk/");
  await expect(page.getByText("No enquiries here yet.")).toBeVisible();
  const buyer = await context.newPage();
  await buyer.goto("/contact/");
  await buyer.getByLabel("Your name").fill("Ali Test");
  await buyer.getByLabel("Email address").fill("ali@example.test");
  await buyer.getByLabel("Company").fill("Meadow Paper");
  await buyer.getByLabel("Message").fill("Can I send artwork next week?");
  await buyer.getByRole("button", { name: "Send message" }).click();
  await expect(buyer.getByText("View received enquiry")).toBeVisible();
  await page.bringToFront();
  await expect(page.locator(".queue")).toContainText("Meadow Paper");
  const scope = page.getByRole("group", { name: "Filter recent enquiries" });
  await scope.getByRole("button", { name: /Closed/ }).click();
  await expect(page.getByText("No matching enquiries")).toBeVisible();
  await scope.getByRole("button", { name: /New/ }).click();
  await expect(page.locator(".queue")).toContainText("Meadow Paper");
  await expect(scope.getByRole("button", { name: /New/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByText("Studio (1)").click();
  await page.getByLabel("Search enquiries").fill("other");
  await expect(page.getByText("No matching enquiries")).toBeVisible();
  await page.getByLabel("Search enquiries").fill("meadow");
  await page.locator(".queue button").click();
  await page
    .getByRole("combobox", { name: "Stage", exact: true })
    .selectOption("In review");
  await expect(page.getByText("New → In review")).toBeVisible();
  await page
    .getByLabel("Internal note")
    .fill("Request a PDF & confirm the shipping date.");
  await page.getByText("Save note").click();
  await expect(page.getByText("Internal note saved")).toBeVisible();
  await page.reload();
  await expect(page.locator("ol")).toContainText(
    "Request a PDF & confirm the shipping date.",
  );
  const [row] = await (
    await page.request.get("/wp-json/foldform/v1/requests")
  ).json();
  expect(row.history).toHaveLength(2);
  const outsider = await browser.newContext();
  const res = await outsider.request.post(
    "http://127.0.0.1:4375/wp-json/foldform/v1/requests/" + row.id,
    { headers: { Origin: "http://127.0.0.1:4375" }, data: { note: "Test" } },
  );
  expect(res.status()).toBe(404);
  await outsider.close();
  await page.getByRole("button", { name: "Use dark theme" }).click();
  await page.getByRole("button", { name: "Activity", exact: true }).click();
  await expect(page.locator(".feed")).toContainText("New → In review");
  await page.getByRole("button", { name: "Account settings" }).click();
  await page.getByLabel("Display name").fill("Ali Khan");
  await page.getByText("Save changes").click();
  await page.reload();
  await expect(page.getByLabel("Display name")).toHaveValue("Ali Khan");
  await expect(page.locator(".night")).toBeVisible();
});
