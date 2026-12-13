import { expect, test } from "@playwright/test";

test.describe("Vivaah Couture E2E Storefront Flows", () => {
  test("homepage renders luxury hero, occasions, colors, and footer", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Heirloom Silhouettes/i })).toBeVisible();
    await expect(page.getByText(/Bridal Collection Highlights/i)).toBeVisible();
    await expect(page.getByText(/Shop by Occasion/i)).toBeVisible();
    await expect(page.getByText(/Shop by Color/i)).toBeVisible();
    await expect(page.getByText(/Words From Our Brides/i)).toBeVisible();
  });

  test("category listing, search, and filter controls", async ({ page }) => {
    await page.goto("/collections/bridal-lehengas");
    await expect(page.getByRole("heading", { name: /Bridal Lehengas/i })).toBeVisible();
    await page.getByPlaceholder("Keyword, fabric, style...").fill("Zardozi");
    await page.locator("#sort-select").selectOption("price_desc");
    await expect(page.getByText(/couture piece/i)).toBeVisible();
  });

  test("product detail custom measurements and cart workflow", async ({ page }) => {
    await page.goto("/products/maharani-zardozi-crimson-bridal-lehenga");
    await expect(page.getByRole("heading", { name: /Maharani Zardozi/i })).toBeVisible();
    await page.getByLabel(/Customize Fit/i).check();
    await page.getByRole("button", { name: /Add to Couture Bag/i }).click();
    await expect(page.getByText(/Your Couture Bag/i)).toBeVisible();
  });

  test("registration, login, and checkout navigation", async ({ page }) => {
    await page.goto("/register");
    const uniqueEmail = `bride.${Date.now()}@example.com`;
    await page.getByPlaceholder("Ananya Sharma").fill("Riya Verma");
    await page.getByPlaceholder("ananya@example.com").fill(uniqueEmail);
    await page.getByPlaceholder("••••••••").fill("BrideSecure#2026");
    await page.getByRole("button", { name: /Register/i }).click();
    await expect(page).toHaveURL(/\/account/);

    await page.goto("/checkout");
    await expect(page.getByRole("heading", { name: /Checkout & Payment/i })).toBeVisible();
  });
});
