import { expect, test } from "@playwright/test";

test("checks a website and adds it to the monitored websites list", async ({
  page,
}) => {
  await page.goto("/");

  await page.getByLabel("Website to check").fill("reachable.halo.test");
  await page.getByRole("button", { name: "Check website" }).click();

  await expect(
    page.getByRole("heading", { name: "Reachable from the current network" }),
  ).toBeVisible();
  await expect(
    page.locator(".result-card").getByText("Fixture site is reachable."),
  ).toBeVisible();

  await page.getByRole("button", { name: "Add to monitored websites" }).click();

  const monitorCard = page
    .locator(".monitor-card")
    .filter({ has: page.getByRole("heading", { name: "reachable.halo.test" }) })
    .first();

  await expect(
    monitorCard.getByRole("heading", { name: "reachable.halo.test" }),
  ).toBeVisible();
  await expect(monitorCard.getByText("100.0%")).toBeVisible();
});

test("shows a clear validation message for invalid input", async ({ page }) => {
  await page.goto("/");

  await page.getByLabel("Website to check").fill("nota url???");
  await page.getByRole("button", { name: "Check website" }).click();

  await expect(page.getByText("Enter a valid website URL.")).toBeVisible();
});
