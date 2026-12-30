import { test, expect } from "@playwright/test";

test("phone keyboard reaches the menu and Escape restores the toggle", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Open navigation" });
  await toggle.press("Enter");
  await page.keyboard.press("Tab");
  await expect(page.locator("#nav button")).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(page.locator("#nav .sheet a").first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await expect(page.locator("#nav")).toBeHidden();
});

test("quote survives browser history and reload, and clears after success", async ({
  page,
}) => {
  await page.goto("/quote/?box=mailers&mode=before");
  await page.getByLabel("Quantity").fill("655");
  await page.getByLabel("Width").fill("222");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Your name").fill("Test Buyer");
  await page.getByLabel("Email address").fill("buyer@example.test");
  await page.getByLabel("Project notes").fill("Use the second proof");
  await page.goBack();
  await expect(page.getByLabel("Quantity")).toHaveValue("655");
  await page.getByLabel("Quantity").fill("8");
  await page.goForward();
  await expect
    .poll(() => page.evaluate(() => history.state?.details))
    .toBe(false);
  await expect(page.getByLabel("Quantity")).toHaveValue("8");
  await page.getByLabel("Quantity").fill("655");
  await page.goForward();
  await expect(page.getByLabel("Your name")).toHaveValue("Test Buyer");
  await page.getByRole("button", { name: "After", exact: true }).click();
  await page.reload();
  await expect(page.getByLabel("Email address")).toHaveValue(
    "buyer@example.test",
  );
  await expect(page.getByLabel("Project notes")).toHaveValue(
    "Use the second proof",
  );
  await expect(page.locator(".recap")).toContainText("655 × Mailers");
  await expect(page.locator(".recap")).toContainText("300 × 222 × 95");
  await expect(page.locator("form small")).toContainText("test inbox");
  await page.getByText("Request quote", { exact: true }).click();
  await expect(page.getByText("View received enquiry")).toBeVisible();
  expect(
    await page.evaluate(() =>
      Object.keys(sessionStorage).filter((k) => k.startsWith("ff-quote-")),
    ),
  ).toEqual([]);
  await page.reload();
  await expect(page.getByLabel("Quantity")).toHaveValue("500");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByLabel("Email address")).toHaveValue("");
});
