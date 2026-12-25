import { test, expect } from "@playwright/test";
test("duplex and project lifecycle", async ({ page: p }) => {
  test.setTimeout(150000);
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).click({ timeout: 10000 });
  const shot = async (name: string) => {
    await p.waitForTimeout(500);
    await p.screenshot({ path: "evidence/v2-" + name + ".png" });
  };
  await p.setViewportSize({ width: 1480, height: 920 });
  await p.goto("/");
  await click("Try demo");
  await p.locator("canvas").waitFor();
  await shot("plan");
  await click("Split");
  await p.locator("canvas[data-engine]").waitFor();
  await shot("split");
  await click("Plan");
  await click("Products");
  await p.getByLabel("Product category").selectOption("Kitchen");
  await shot("products");
  await click("Kitchen");
  await expect(p.getByText("Kitchen · catalogue")).toBeVisible();
  await expect(p.getByText("Kitchen mixer tap")).toBeVisible();
  await expect(p.getByText("Granite countertop")).toBeVisible();
  await shot("kitchen-context");
  await click("Bedroom");
  await expect(p.locator(".shelf").getByText("Queen bed")).toBeVisible();
  await click("Bathroom");
  await expect(p.getByText("Freestanding bathtub")).toBeVisible();
  await expect(p.getByText("Western toilet")).toBeVisible();
  await shot("bathroom-context");
  await click("Rainwater");
  await expect(p.getByText("Preliminary rainwater estimate")).toBeVisible();
  await expect(p.getByText("57,600 L potential annual collection")).toBeVisible();
  await shot("rainwater-context");
  const kitchenRoom = await p
    .getByLabel("Element")
    .locator("option")
    .filter({ hasText: "Kitchen" })
    .first()
    .getAttribute("value");
  await p.getByLabel("Element").selectOption(kitchenRoom || "");
  await expect(p.locator(".shelf h3")).toHaveText("Kitchen · room kit");
  await expect(p.locator(".shelf").getByText("Kitchen mixer tap")).toBeVisible();
  await p.getByLabel("Element").selectOption("");
  await click("Products");
  await click("3D");
  await p.locator("canvas[data-engine]").waitFor();
  const view = p.getByLabel("3D view");
  await shot("stacked");
  for (const mode of ["Exterior", "Dollhouse", "Exploded", "X-ray"]) {
    await view.selectOption(mode);
    await shot(mode);
  }
  await p.getByLabel("3D view").selectOption("Exploded");
  await p.getByLabel("Explosion distance").fill("4");
  await expect(p.getByText("R1 · Saved")).toBeVisible();
  await click("Walk");
  await p.getByRole("button", { name: /Sit · Linen/ }).click({ timeout: 8000 });
  await shot("seated");
  await p
    .getByRole("button", { name: /Switch on · Television/ })
    .click({ timeout: 8000 });
  await shot("tv");
  await p.getByRole("button", { name: /Stand · Linen/ }).click();
  await p
    .getByRole("button", { name: /Open · Oak door/ })
    .first()
    .click({ timeout: 6000 });
  await expect(
    p.getByRole("button", { name: /Close · Oak door/ }).first(),
  ).toBeVisible();
  await p.getByRole("button", { name: /Switch on · Reading/ }).click();
  await expect(
    p.getByRole("button", { name: /Switch off · Reading/ }),
  ).toBeVisible();
  await p.keyboard.down("KeyD");
  await p.waitForTimeout(360);
  await p.keyboard.up("KeyD");
  await shot("walk");
  await click("Stats");
  console.log("Walk sample", await p.locator(".coords").textContent());
  await click("Stats");
  await p
    .getByLabel("Teleport to room")
    .selectOption({ label: "Ground · Oak stair" });
  await p.keyboard.down("w");
  await expect(p.locator(".minimap")).toContainText("Floor 1", {
    timeout: 16000,
  });
  await p.keyboard.up("w");
  await shot("upstairs");
  await click("Exit tour");
  await click("Projects");
  await click("Manage Courtyard duplex · Demo");
  await click("Move to Trash");
  await click("Trash");
  await click("Manage Courtyard duplex · Demo");
  await click("Restore");
  await click("Recent");
  await expect(p.getByText("Courtyard duplex · Demo")).toBeVisible();
  await click("New project");
  await p.getByText("Courtyard duplex", { exact: true }).waitFor();
  await shot("templates");
  await p.getByText("Courtyard duplex", { exact: true }).click();
  await click("Create project");
  await p.getByText("R1 · Saved").waitFor();
  await click("Floors");
  await click("Add floor");
  await expect(p.getByText("Floor 2", { exact: false }).first()).toBeAttached();
  await click("Review changes");
  await click("Approve revision");
  await p.getByText("R2 · Saved").waitFor();
  expect(errors).toEqual([]);
});

test("custom outline, measurements and furniture recovery", async ({
  page: p,
}) => {
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).click({ timeout: 9000 });
  await p.goto("/");
  await click("Try demo");
  await p.locator("canvas").waitFor();
  await click("Projects");
  await expect(p.getByRole("button", { name: "New project" })).toBeVisible({ timeout: 20000 });
  await click("New project");
  await click("Blank plot");
  await p.getByLabel("Project name").fill("Bespoke");
  await click("Create project");
  const canvas = p.locator("canvas");
  await canvas.waitFor();
  await click("Draw tools");
  async function mark(dx: number, dy: number) {
    const b = (await canvas.boundingBox())!;
    await p.mouse.click(b.x + b.width / 2 + dx, b.y + b.height / 2 + dy);
  }
  await click("Plot");
  for (const [x, y] of [
    [-100, -170],
    [100, -170],
    [100, 70],
    [45, 70],
    [45, 165],
    [-100, 165],
  ])
    await mark(x, y);
  await click("Close shape");
  await expect(p.getByText("Plot coordinates")).toBeVisible();
  await click("Measure");
  await mark(-45, 0);
  await mark(25, 0);
  await expect(p.locator(".coords")).toContainText("Δ");
  await click("Products");
  await p.getByLabel("Product category").selectOption("Custom");
  await click("Draw custom profile");
  for (const [x, y] of [
    [-45, -30],
    [30, -30],
    [50, 30],
    [-35, 20],
  ])
    await mark(x, y);
  await click("Close shape");
  await click("Products");
  await p
    .getByRole("combobox", { name: "Material", exact: true })
    .selectOption("Stone");
  await click("Review changes");
  await click("Approve revision");
  await p.getByText("R2 · Saved").waitFor();
  await p.reload();
  await p.getByText("Bespoke", { exact: true }).click();
  await expect(p.getByLabel("Element").locator("option")).toHaveCount(2);
  await click("3D");
  await p.locator("canvas[data-engine]").waitFor();
});

test("room overlap diagnostics identify both rooms and undo restores the design", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByText("Try demo").click();
  const picker = p.getByLabel("Element", { exact: true });
  const opt = picker.locator("option").filter({ hasText: "Bedroom 2" }).first();
  await picker.selectOption({ value: (await opt.getAttribute("value"))! });
  const y = p.getByRole("textbox", { name: "Y · m", exact: true });
  await y.fill("10.5 m");
  await y.press("Enter");
  await expect(p.locator(".error").first()).toContainText("overlap by");
  await expect(p.getByRole("button", { name: /Locate Bedroom/ })).toHaveCount(
    2,
  );
  await p.getByText("Locate Bedroom 1").click();
  await p.screenshot({ path: "evidence/v2-diagnostics.png" });
  await p.getByText("Undo edit").click();
  await expect(p.getByText("R1 · Saved")).toBeVisible();
});

test("georeference demo and compare survey", async ({page})=>{
 await page.goto("/");
 await page.getByRole("button",{name:"Try demo"}).click();
 await page.getByText("Land · WGS84 survey").click();
 await page.getByLabel("Origin · longitude, latitude").fill("80,13");
 await page.getByLabel("Field area").fill("176");
 await page.getByText("Apply survey").click();
 await expect(page.getByText(/design − field 0.39/)).toBeVisible();
 const url=await page.getByText("Export private GeoJSON").getAttribute("href");
 const ring=JSON.parse(decodeURIComponent(url!.split(",")[1])).geometry.coordinates[0];
 expect(ring[0]).toEqual(ring.at(-1));
 await page.screenshot({path:"evidence/survey.png"});
});
