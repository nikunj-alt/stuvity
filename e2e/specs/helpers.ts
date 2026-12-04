import { Page } from "@playwright/test";

/**
 * Session-storage keys used by the app's guest demo mode
 * (see src/lib/guest.ts).
 */
export const GUEST_KEY = "stuvity_guest";
export const GUEST_ID_KEY = "stuvity_guest_id";

/**
 * Seed a guest session before the app boots. The AuthProvider reads
 * `isGuestMode()` from sessionStorage on mount, so setting these keys
 * before the first navigation grants app access without depending on the
 * real "Explore as Guest Demo" button (which is exercised separately in
 * guest-demo.spec.ts).
 */
export function seedGuest(page: Page): void {
  page.addInitScript(
    ([guestKey, guestIdKey]) => {
      window.sessionStorage.setItem(guestKey, "1");
      window.sessionStorage.setItem(guestIdKey, crypto.randomUUID());
    },
    [GUEST_KEY, GUEST_ID_KEY] as const
  );
}

/**
 * Begin a guest session through the real login UI and wait for the
 * redirect into the app shell (/home).
 */
export async function beginGuestViaUi(page: Page): Promise<void> {
  await page.goto("/login");
  await page.getByRole("button", { name: "Explore as Guest Demo" }).click();
  await page.waitForURL("**/home");
}
