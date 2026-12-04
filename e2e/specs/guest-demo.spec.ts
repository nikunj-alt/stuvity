import { test, expect } from "@playwright/test";
import { beginGuestViaUi, seedGuest } from "./helpers";

/**
 * Guest demo mode journey.
 *
 * The guest path is the only way to explore the app without an account.
 * We verify (a) the real UI entry point on /login and (b) that a seeded
 * guest session grants access to the app shell (/home).
 */
test.describe("Guest demo mode", () => {
  test("guest can start from the login page and land on home", async ({
    page,
  }) => {
    await beginGuestViaUi(page);
    await expect(page.getByRole("heading", { name: "WELCOME" })).toBeVisible();
  });

  test("a seeded guest session grants access to the app shell", async ({
    page,
  }) => {
    seedGuest(page);
    await page.goto("/home");
    await expect(page.getByRole("heading", { name: "WELCOME" })).toBeVisible();
  });
});
