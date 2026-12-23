import path from "node:path";
import { test, expect } from "@playwright/test";

const FIXTURE_PATH = path.join(__dirname, "fixtures", "launch-codes.txt");

/**
 * End-to-end golden path: sign up, land on a pre-indexed "Getting Started"
 * space, upload a new document, and ask a question whose answer only exists
 * in that uploaded document, confirming the full ingest -> retrieve -> answer
 * -> cite pipeline works (via the heuristic fallback, since CI has no
 * OPENAI_API_KEY configured).
 */
test("a new user can sign up, upload a document, and get a cited answer", async ({ page }) => {
  const uniqueEmail = `e2e-${Date.now()}@example.com`;

  await page.goto("/signup");
  await page.getByLabel("Full name").fill("Playwright Tester");
  await page.getByLabel("Email").fill(uniqueEmail);
  await page.getByLabel("Password").fill("correct-horse-battery-staple");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL("/dashboard", { timeout: 15000 });
  const spaceCard = page.getByRole("heading", { name: "Getting Started" });
  await expect(spaceCard).toBeVisible();

  await spaceCard.click();
  await expect(page).toHaveURL(/\/spaces\//, { timeout: 20000 });

  await page.getByRole("button", { name: /upload/i }).click();
  await page.locator('input[type="file"]').setInputFiles(FIXTURE_PATH);

  await expect(page.getByText("launch-codes.txt")).toBeVisible({ timeout: 10000 });
  const documentCard = page.getByText("launch-codes.txt").locator("../../..");
  await expect(documentCard.getByText("Ready")).toBeVisible({ timeout: 20000 });

  const questionInput = page.getByPlaceholder("Ask a question about your documents...");
  await questionInput.fill("What is the internal codename for this release?");
  await questionInput.press("Enter");

  await expect(page.getByText(/PURPLE-FALCON-SEVEN/i)).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole("button", { name: /^\[1\] launch-codes\.txt/ })).toBeVisible();
});
