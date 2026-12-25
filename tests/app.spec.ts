import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
test("engineer change workflow", async ({ page: p }) => {
  const problems: string[] = [];
  p.on("pageerror", (e) => problems.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") problems.push(m.text());
  });
  p.on("requestfailed", (r) => {
    if (
      !r.url().endsWith("/report.pdf") ||
      r.failure()?.errorText !== "net::ERR_ABORTED"
    )
      problems.push(r.url() + r.failure()?.errorText);
  });
  const shot = (name: string) =>
    p.screenshot({ path: "evidence/" + name + ".png", fullPage: true });
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).click();
  const fill = (label: string, s: string) => p.getByLabel(label).fill(s);
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.goto("/");
  await p.getByText("Get started").waitFor();
  await shot("home");
  await click("Get started");
  const email = Date.now() + "@example.test";
  await fill("Email", email);
  await fill("Full name", "Asha");
  await fill("Password", "for test only");
  await click("Register");
  await click("Profile");
  await fill("bio", "Residential designer");
  await click("Save profile");
  await p.getByText("Profile saved").waitFor();
  await p.locator("input[type=file]").setInputFiles("evidence/home.png");
  await p.getByText("Unverified", { exact: false }).waitFor();
  await fill("Property name", "Villa");
  await fill("Year", "2024");
  await click("Add completed property");
  await p.getByText(/Villa ·/).waitFor();
  await click("Log out");
  await click("Sign in");
  await fill("Email", email);
  await fill("Password", "for test only");
  await p.locator("form .primary").click();
  await click("New project");
  await fill("Project name", "Marina House");
  await click("Create project");
  await p.locator("canvas").waitFor();
  await shot("studio");
  const start = Date.now();
  await click("3D");
  await p.locator("canvas[data-engine]").waitFor({ timeout: 8000 });
  await p.waitForFunction(() => {
    const c = document.querySelector<HTMLCanvasElement>("canvas[data-engine]");
    return c && c.width > 300 && c.toDataURL().length > 10000;
  });
  console.log(
    "First rendered 3D view including chunk and click (ms)",
    Date.now() - start,
  );
  await shot("three");
  await click("Kalavai");
  await p.getByText("Bill of quantities").waitFor();
  await click("Review changes");
  await click("Compare moves · Kitchen");
  await expect(p.locator(".option")).toHaveCount(8);
  await p.locator(".option").last().click();
  await expect(p.getByText(/service \/ column/)).toBeVisible();
  await p.locator(".option").first().click();
  await expect(p.getByText("Approve revision")).toBeEnabled();
  await shot("impact");
  await click("Approve revision");
  await p.getByText("R2 · Saved").waitFor();
  const file = p.waitForEvent("download");
  await p.getByText("Saved R2 · PDF").click();
  await (await file).saveAs("evidence/report.pdf");
  expect(readFileSync("evidence/report.pdf").subarray(0, 5).toString()).toBe(
    "%PDF-",
  );
  await p.reload();
  await p.getByText(/Marina House/).click();
  await p.getByText("R2 · Saved").waitFor();
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("mobile");
  await click("Site");
  await p.getByLabel("Entry type").selectOption("Expense");
  await fill("Title", "Excavator");
  await fill("Rate · INR", "750.50");
  await click("Record entry");
  await expect(p.getByText(/Costs ₹750.50/)).toBeVisible();
  expect(problems).toEqual([]);
});
test("draw and drag", async ({ page: p }) => {
  await p.goto("/");
  await p.getByText("Try demo").click();
  await p.locator("canvas").waitFor();
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).click();
  await click("Projects");
  await click("New project");
  await p.getByLabel("Project name").fill("Blank");
  await p.getByLabel("Local layout").selectOption("-1");
  await click("Create project");
  const canvas = p.locator("canvas");
  await canvas.waitFor();
  const bounds = (await canvas.boundingBox())!;
  const x = bounds.x + bounds.width / 2,
    y = bounds.y + bounds.height / 2;
  await click("Draw tools");
  async function drag(a: number, b: number, c: number, d: number) {
    await p.mouse.move(x + a, y + b);
    await p.mouse.down();
    await p.mouse.move(x + c, y + d, { steps: 8 });
    await p.mouse.up();
  }
  await click("Room");
  await drag(-95, -95, 95, 95);
  await click("Draw tools");
  const resized = (await canvas.boundingBox())!;
  const cx = resized.x + resized.width / 2,
    cy = resized.y + resized.height / 2;
  await click("Wall");
  await p.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await p.mouse.move(cx - 95, cy);
  await p.mouse.down();
  await p.mouse.move(cx + 95, cy, { steps: 8 });
  await p.mouse.up();
  await click("Door");
  await p.mouse.click(cx, cy + 2);
  await expect(p.getByLabel("Element").locator("option")).toHaveCount(4);
  await click("Window");
  await p.mouse.click(cx + 58, cy + 2);
  await expect(p.getByLabel("Element").locator("option")).toHaveCount(5);
  await click("Living");
  await p.getByRole("button", { name: /Linen sofa/ }).first().click();
  const furnished = (await canvas.boundingBox())!;
  await p.mouse.click(furnished.x + furnished.width / 2, furnished.y + furnished.height / 2 + 60);
  await expect(p.getByLabel("Element").locator("option")).toHaveCount(6);
  await click("Review changes");
  await click("Approve revision");
  await p.getByText("R2 · Saved").waitFor();
});
