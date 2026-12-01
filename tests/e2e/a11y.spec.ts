import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Accessibility (T1.18, PAGE-04): axe-core WCAG 2.2 A/AA on every public page at 375/768/1280,
 * plus the open mobile menu and chat panel. Serious and critical violations fail the test.
 */
const PAGES = [
  "/",
  "/about-us",
  "/wholesale-products",
  "/wholesale-products/steel-water-bottle-750",
  "/amazon-fba",
  "/noon-fbn",
  "/china-sourcing-logistics",
  "/3pl",
  "/virtual-assistant",
  "/amazon-private-label",
  "/noon-private-label-brand-support",
  "/contact",
  "/success-stories",
  "/rfq",
  "/legal/privacy",
];

// Measure the settled page: entrance animations are skipped with reduced motion (the site honours it).
test.use({ reducedMotion: "reduce" });

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: "bst_consent", value: "essential", url: baseURL ?? "http://localhost:3000" }]);
});

async function audit(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const blocking = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  const summary = violations.map((v) => `${v.impact} ${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
  if (summary.length) console.log(`[a11y] ${label}\n  ${summary.join("\n  ")}`);
  expect(blocking.map((v) => `${v.id}: ${v.help}`), label).toEqual([]);
}

for (const path of PAGES) {
  test(`a11y ${path}`, async ({ page }, info) => {
    await page.goto(path, { waitUntil: "networkidle" });
    await audit(page, `${path} @ ${info.project.name}`);
  });
}

test("a11y: mobile menu and chat panel open", async ({ page }, info) => {
  await page.goto("/", { waitUntil: "networkidle" });
  if (info.project.name !== "desktop-1280") {
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await audit(page, `menu @ ${info.project.name}`);
    await page.keyboard.press("Escape");
  } else {
    // Desktop "Services" menu, opened from the keyboard.
    const services = page.getByRole("navigation", { name: "Main navigation" }).first().getByRole("button", { name: "Services" });
    await services.focus();
    await page.keyboard.press("Enter");
    await expect(services).toHaveAttribute("aria-expanded", "true");
    await audit(page, `services menu @ ${info.project.name}`);
    await page.keyboard.press("Escape");
    await expect(services).toHaveAttribute("aria-expanded", "false");
    await expect(services).toBeFocused();
  }
  await page.getByRole("button", { name: "Open chat assistant" }).click();
  await audit(page, `chat @ ${info.project.name}`);
});
