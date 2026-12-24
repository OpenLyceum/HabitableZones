/**
 * Keyboard and pointer input on the Circumstellar screen, in a real browser.
 */
import { expect, type Page, test } from "@playwright/test";
import type { Node } from "scenerystack/scenery";
import type { CircumstellarModel } from "../../src/circumstellar/model/CircumstellarModel.js";

type SimulationWindow = {
  phet: { joist: { sim: { selectedScreenProperty: { value: { model: CircumstellarModel; view: Node } } } } };
};

/** An age at which the Sun is a giant that destroys planets within about 1.3 AU. */
const GIANT_AGE_MYR = 12_040;

const pageErrors: string[] = [];

test.beforeEach(async ({ page }) => {
  pageErrors.length = 0;
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.setViewportSize({ width: 1024, height: 660 });
  await page.goto("/?ea&screens=1");
  await expect(page.getByRole("slider", { name: "Star Mass" })).toBeAttached({ timeout: 60_000 });
});

test.afterEach(() => {
  expect(pageErrors).toEqual([]);
});

function readModel(page: Page) {
  return page.evaluate(() => {
    const model = (window as unknown as SimulationWindow).phet.joist.sim.selectedScreenProperty.value.model;
    return {
      age: model.ageProperty.value,
      distance: model.effectivePlanetDistanceProperty.value,
      destroyed: model.isPlanetDestroyedProperty.value,
      starMass: model.catalogStarMassProperty.value,
    };
  });
}

function setAgeAndDistance(page: Page, age: number, distanceAU: number) {
  return page.evaluate(
    ([newAge, newDistance]) => {
      const model = (window as unknown as SimulationWindow).phet.joist.sim.selectedScreenProperty.value.model;
      model.ageProperty.value = newAge;
      model.setEffectivePlanetDistanceAU(newDistance);
    },
    [age, distanceAU] as const,
  );
}

/** Page x of a distance on the diagram at the default zoom, and the page y of the planet. */
function planetPoint(page: Page, distanceAU: number) {
  return page.evaluate((distance) => {
    const { view } = (window as unknown as SimulationWindow).phet.joist.sim.selectedScreenProperty.value;
    const matrix = view.getUniqueTrail().getMatrix();
    // Diagram box at (12, 12), star 92 px from its left edge and 100 px down, 500 px per AU.
    return { x: matrix.m00() * (12 + 92 + 500 * distance) + matrix.m02(), y: matrix.m11() * 112 + matrix.m12() };
  }, distanceAU);
}

test("destroying the planet with the arrow keys leaves input working", async ({ page }) => {
  await setAgeAndDistance(page, GIANT_AGE_MYR, 1.6);
  expect((await readModel(page)).destroyed).toBe(false);
  // The planet is a focusable div with a sibling label, and comes first in the play area
  const planet = page.locator('div[tabindex="0"]').first();
  await planet.focus();
  for (let i = 0; i < 80 && !(await readModel(page)).destroyed; i++) {
    await page.keyboard.press("ArrowLeft");
  }
  expect((await readModel(page)).destroyed).toBe(true);
  await expect(planet).toBeFocused();

  // The planet can be moved back out
  for (let i = 0; i < 20 && (await readModel(page)).destroyed; i++) {
    await page.keyboard.press("ArrowRight");
  }
  expect((await readModel(page)).destroyed).toBe(false);

  await page.getByRole("button", { name: "Reset All" }).press("Enter");
  expect(await readModel(page)).toMatchObject({ age: 0, distance: 1, destroyed: false });
});

test("destroying the planet with the mouse does not end the drag", async ({ page }) => {
  await setAgeAndDistance(page, GIANT_AGE_MYR, 1.6);
  const start = await planetPoint(page, 1.6);
  const close = await planetPoint(page, 0.5);
  const pastStar = await planetPoint(page, -0.1);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(close.x, close.y, { steps: 5 });
  await expect.poll(async () => (await readModel(page)).destroyed).toBe(true);
  await page.mouse.move(pastStar.x, pastStar.y, { steps: 5 });
  await expect.poll(async () => (await readModel(page)).distance).toBeLessThan(0.02);
  await page.mouse.move(start.x, start.y, { steps: 5 });
  await expect.poll(async () => (await readModel(page)).destroyed).toBe(false);
  await page.mouse.up();
  await page.getByRole("button", { name: "Reset All" }).press("Enter");
  expect(await readModel(page)).toMatchObject({ age: 0, distance: 1 });
});

test("the star slider steps through every catalog mass", async ({ page }) => {
  const slider = page.getByRole("slider", { name: "Star Mass" });
  await expect(slider).toHaveAttribute("aria-valuetext", "1 M☉");
  await slider.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", "30 M☉");
  await slider.press("ArrowLeft");
  await expect(slider).toHaveAttribute("aria-valuetext", "15 M☉");
  expect((await readModel(page)).starMass).toBe(15);
});

test("the Orbital Radius slider moves in steps of about 1%, finer with Shift", async ({ page }) => {
  const slider = page.getByRole("slider", { name: "Planet Distance" });
  await slider.press("ArrowRight");
  expect((await readModel(page)).distance).toBeCloseTo(1.0116, 3);
  await expect(slider).toHaveAttribute("aria-valuetext", "1.012 AU");
  await slider.press("ArrowLeft");
  expect((await readModel(page)).distance).toBeCloseTo(1, 9);
  await slider.press("Shift+ArrowLeft");
  expect((await readModel(page)).distance).toBeCloseTo(0.9977, 3);
});

test("a preset's buttons move the planet to its other planets", async ({ page }) => {
  await page.evaluate(() => {
    const model = (window as unknown as SimulationWindow).phet.joist.sim.selectedScreenProperty.value.model;
    model.selectedRealSystemIdProperty.value = "hd40307";
  });
  await page.getByRole("button", { name: "Move Planet to Orbit of Planet d" }).press("Enter");
  expect((await readModel(page)).distance).toBeCloseTo(0.134, 6);
});
