import { test, expect } from "@playwright/test";
import { seedGuest } from "./helpers";

/**
 * Admin console access control.
 *
 * The admin dashboard is protected: guests are blocked with an "Access
 * restricted" card. We assert the guest denial path (anonymous visitors are
 * already covered by the protected-route redirect guard in
 * authentication.spec.ts).
 */
test.describe("Admin console access control", () => {
  test("guests are blocked from the admin dashboard", async ({ page }) => {
    seedGuest(page);
    await page.goto("/admin");

    await expect(
      page.getByRole("heading", { name: "Access restricted" })
    ).toBeVisible();
    await expect(
      page.getByText(/Guests cannot access the admin dashboard/i)
    ).toBeVisible();
  });
});
