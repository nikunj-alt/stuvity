import { test, expect } from "@playwright/test";

/**
 * Authentication / sign-in journey.
 *
 * The sign-in form lives at /login. We exercise the UI shape, client-side
 * validation, and the unauthenticated redirect guard on protected pages.
 * Real credential exchange with Supabase is intentionally not attempted:
 * it requires a seeded user and live backend, which is out of scope for a
 * deterministic suite.
 */
test.describe("Authentication", () => {
  test("sign-in form renders email/password fields and actions", async ({
    page,
  }) => {
    await page.goto("/login");

    await expect(
      page.getByRole("heading", { name: /Sign in to your desk/i })
    ).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Continue with Google/i })
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Explore as Guest Demo" })
    ).toBeVisible();
  });

  test("rejects empty credentials with a validation message", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(
      page.getByText("Please enter your email and password.")
    ).toBeVisible();
  });

  test("redirects anonymous visitors away from protected pages", async ({
    page,
  }) => {
    await page.goto("/home");
    await page.waitForURL("**/login");
    await expect(page).toHaveURL(/\/login$/);
  });
});
