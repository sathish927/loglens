import { expect, test } from "@playwright/test";

const ARTIFACT_DIR =
  "C:/Users/Sathish/.gemini/antigravity/brain/f17bd5b4-32d3-4ecf-b4ba-3d57048bc71d";

test.describe("LogLens E2E Verification", () => {
  test("desktop 1440px: loads cleanly, clickable demo preview, features dialog, stack selector", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await expect(
      page.getByRole("heading", { name: /Turn Chaos into Clarity\./i })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Sign In" }).first()
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Sign Up" }).first()
    ).toBeVisible();

    await page.screenshot({
      path: `${ARTIFACT_DIR}/playwright-1440.png`,
      fullPage: false,
    });

    // Clickable transaction preview in #demo
    const demoSection = page.locator("#demo");
    await demoSection.scrollIntoViewIfNeeded();
    await demoSection.getByRole("button", { name: /ORD-88210/i }).click();
    await expect(
      demoSection.getByText(/All payments are going through smoothly/i)
    ).toBeVisible();

    // Capabilities Dialog (#features)
    const featuresSection = page.locator("#features");
    await featuresSection.scrollIntoViewIfNeeded();
    await featuresSection
      .getByRole("button", { name: /Structured Payment Validation/i })
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();

    // Tech Stack removed from service landing page
    await expect(page.locator("#stack")).toHaveCount(0);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("sitemap.xml and robots.txt are served cleanly", async ({ request }) => {
    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.status()).toBe(200);
    const sitemapText = await sitemapRes.text();
    expect(sitemapText).toContain("<urlset");

    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const robotsText = await robotsRes.text();
    expect(robotsText).toContain("Disallow: /ghost");
  });

  test("mobile 390px: no horizontal overflow and mobile menu works", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow).toBe(false);

    await page.screenshot({
      path: `${ARTIFACT_DIR}/playwright-390.png`,
      fullPage: false,
    });

    await page.getByRole("button", { name: /Open navigation menu/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: /Close menu/i }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  test("clerk proxy protects /merchant and /api/merchant/transactions", async ({
    page,
    request,
  }) => {
    const apiRes = await request.get("/api/merchant/transactions", {
      maxRedirects: 0,
    });
    expect(apiRes.status()).toBe(401);

    await page.goto("/merchant", { waitUntil: "domcontentloaded" });
    await page.waitForURL("**/login**", { timeout: 15000 });
    await expect(page.getByText(/Sign in/i).first()).toBeVisible({
      timeout: 15000,
    });
  });

  test("/sign-up renders Clerk sign-up flow", async ({ page }) => {
    await page.goto("/sign-up", { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/Create your account/i).first()).toBeVisible({
      timeout: 15000,
    });
  });

  test("/ghost triggers payment for selected merchant to AWS S3", async ({
    page,
  }) => {
    await page.goto("/ghost", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /CityCare Clinic/i }).click();
    await page.getByRole("button", { name: /Paid Success/i }).click();
    await expect(page.getByText(/Dispatched to AWS S3/i)).toBeVisible({
      timeout: 35000,
    });
  });

  test("404 page renders branded fallback", async ({ page }) => {
    await page.goto("/this-route-does-not-exist", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("heading", { name: /Lost in the log stream\./i })
    ).toBeVisible();
  });
});
