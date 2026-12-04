import { test, expect } from "@playwright/test";
import { seedGuest } from "./helpers";

/**
 * Subscription gating display journey.
 *
 * The pricing page is the public face of the paywall. For a visitor with
 * no account (guest/anonymous), upgrade actions must be gated behind
 * sign-up rather than being immediately executable — we assert that the
 * plan cards, prices, and gated CTAs render correctly.
 */
test.describe("Subscription gating display", () => {
  test("anonymous visitor sees plans, prices, and gated upgrade CTAs", async ({
    page,
  }) => {
    seedGuest(page);
    await page.goto("/pricing");

    await expect(page.getByRole("heading", { name: "Pricing" })).toBeVisible();

    // Both plans are rendered with their names.
    await expect(page.getByRole("heading", { name: "Free" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Pro" })).toBeVisible();

    // Yearly is the default billing period: ₹0 free / ₹599 pro.
    await expect(page.getByText("₹0", { exact: false })).toBeVisible();
    await expect(page.getByText("₹599", { exact: false })).toBeVisible();

    // Without an account, upgrades are gated behind sign-up.
    await expect(
      page.getByRole("button", { name: "Sign up to get Free" })
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Sign up to get Pro" })
    ).toBeVisible();

    // Demo checkout notice is surfaced.
    await expect(page.getByText(/Demo checkout:/i)).toBeVisible();
  });
});
