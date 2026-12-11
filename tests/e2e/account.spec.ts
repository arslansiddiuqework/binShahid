import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

/** Customer accounts (CUST-03): real sign-up through the API, worker and Mailpit. */
const MAILPIT = process.env.E2E_MAILPIT_URL ?? "http://localhost:8025";
const PASSWORD = "correct horse battery";

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: "bst_consent", value: "essential", url: baseURL ?? "http://localhost:3000" }]);
});

async function mailLink(request: APIRequestContext, to: string, subject: string): Promise<string> {
  let link = "";
  await expect(async () => {
    const list = await (await request.get(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${to}" subject:"${subject}"`)}`)).json();
    const text = (await (await request.get(`${MAILPIT}/api/v1/message/${list.messages[0].ID}`)).json()).Text as string;
    link = /https?:\/\/\S+#token=\S+/.exec(text)?.[0] ?? "";
    expect(link).not.toBe("");
  }).toPass({ timeout: 20_000 });
  return link;
}

/** Open the emailed page on the site under test (the link uses WEB_URL). */
const path = (link: string) => {
  const u = new URL(link);
  return u.pathname + u.hash;
};

async function fillDetails(page: Page) {
  await page.getByLabel("First name").fill("Test");
  await page.getByLabel("Last name").fill("Buyer");
  await page.getByLabel("Phone number").fill("+971 50 000 0000");
  await page.getByLabel("Country").selectOption("AE");
  await page.getByLabel("Address", { exact: true }).fill("[PLACEHOLDER] Dubai");
}

test("sign up, confirm by email, see prices, send an RFQ, log out, reset the password", async ({ page, request }, info) => {
  test.setTimeout(120_000);
  const email = `e2e-${info.project.name}-${Date.now()}@example.com`;
  await page.goto("/signup", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Please accept the terms to create an account.")).toBeVisible();

  await fillDetails(page);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Create a password").fill(PASSWORD);
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();

  // Not usable until confirmed.
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Confirm your email address before logging in.")).toBeVisible();

  await page.goto(path(await mailLink(request, email, "Confirm your email address")), { waitUntil: "networkidle" });
  await expect(page).toHaveURL(/\/verify-email$/); // the token leaves the address bar
  await page.getByRole("button", { name: "Confirm my email" }).click();
  await expect(page.getByRole("heading", { name: "Hello, Test" })).toBeVisible();

  // Prices appear for customers only (CAT-02).
  await page.goto("/wholesale-products", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Browse for UAE/ }).click();
  await page.getByRole("link", { name: /Stainless steel water bottle/ }).first().click();
  await expect(page.getByText(/AED\s?\d/).first()).toBeVisible();
  await page.getByLabel("Quantity", { exact: true }).fill("240");
  await page.getByRole("button", { name: /Add to RFQ basket/ }).click();
  await page.goto("/rfq/submit", { waitUntil: "networkidle" });
  await expect(page.getByLabel("Full name")).toHaveValue("Test Buyer");
  await page.getByRole("radio", { name: /Wholesale Supply/ }).check();
  await page.getByLabel("Company name").fill("Test Trading LLC");
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  await page.getByRole("button", { name: "Submit RFQ" }).click();
  await expect(page).toHaveURL(/confirmation\?ref=RFQ-AE/);
  const ref = new URL(page.url()).searchParams.get("ref") ?? "none";

  await page.goto("/account", { waitUntil: "networkidle" });
  await expect(page.getByText(ref)).toBeVisible();
  await page.getByLabel("First name").fill("Changed");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: "Hello, Changed" })).toBeVisible();

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.goto("/forgot-password", { waitUntil: "networkidle" });
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Send the link" }).click();
  await expect(page.getByText("a reset link is on its way")).toBeVisible();
  await page.goto(path(await mailLink(request, email, "Reset your password")), { waitUntil: "networkidle" });
  await page.getByLabel("Create a password").fill("a whole new password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page.getByText("Your password has been changed.")).toBeVisible();
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("a whole new password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/account$/);
});

test("account pages need a login, and bad links are explained", async ({ page }) => {
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/login?error=google");
  await expect(page.getByText("Google sign-in didn't work.")).toBeVisible();
  await page.goto("/verify-email");
  await expect(page.getByText("This link is invalid or has expired.")).toBeVisible();
});
