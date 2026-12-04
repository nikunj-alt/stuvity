import { test, expect } from "@playwright/test";
import { seedGuest } from "./helpers";

/**
 * Gyani Baba chat journey.
 *
 * To keep the suite hermetic (no live Gemini calls), the /api/gyani
 * endpoint is stubbed to return a fixed assistant reply. The test asserts
 * the client-side flow: submitting a message adds the user bubble and the
 * assistant response renders in the thread. `send` is mocked with a
 * clearly-labeled canned answer standing in for the external LLM.
 */
test.describe("Gyani Baba chat", () => {
  test("sends a message and renders the assistant response", async ({
    page,
  }) => {
    seedGuest(page);

    await page.route("**/api/gyani", async (route) => {
      if (route.request().method() !== "POST") {
        await route.continue();
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ text: "Mocked reply from Gyani Baba." }),
      });
    });

    await page.goto("/gyani-baba");

    const question = "Explain Newton's first law";
    await page.getByPlaceholder("Ask Gyani Baba anything…").fill(question);
    await page.getByRole("button", { name: "Send message" }).click();

    await expect(page.getByText(question)).toBeVisible();
    await expect(page.getByText("Mocked reply from Gyani Baba.")).toBeVisible();
  });
});
