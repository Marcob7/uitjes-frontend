import { expect, test, type Page } from "@playwright/test";

test("English Ontdek city selection opens the next question", async ({ page }) => {
  await page.goto("/en/ontdek");
  await page.locator("#city-select").selectOption("alkmaar");
  await expect(page).toHaveURL(/\/en\/ontdek\?city=alkmaar&planner=1/);
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("radio").first()).toBeVisible();
});

test("Ontdek does not flash preview when an earlier answer is changed", async ({ page }) => {
  await page.goto("/nl/ontdek");
  await page.locator("#city-select").selectOption("alkmaar");
  await page.getByRole("radio", { name: /met gezin/i }).click();
  await page.getByRole("radio", { name: /^nu\b/i }).click();
  await page.getByRole("radio", { name: /eten & drinken/i }).click();
  await expect(page.getByRole("heading", { name: /dit past bij jouw keuzes/i })).toBeVisible();
  await page.getByRole("button", { name: /keuzes aanpassen/i }).click();
  await page.evaluate(() => {
    const state = window as unknown as { flashSeen: boolean; flashObserver: MutationObserver };
    state.flashSeen = false;
    state.flashObserver = new MutationObserver(() => {
      if ([...document.querySelectorAll('[role="dialog"] h1')].some((el) => el.textContent?.includes("Dit past bij jouw keuzes")) || [...document.querySelectorAll('a[href*="t-stokpaardje"]')].some((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility === "visible")) state.flashSeen = true;
    });
    state.flashObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  await page.getByRole("radio", { name: /alleen op pad/i }).click();
  await expect(page.getByRole("radio", { name: /^nu\b/i })).toBeVisible();
  await expect(page).toHaveURL(/companion=solo/);
  expect(await page.evaluate(() => (window as unknown as { flashSeen: boolean }).flashSeen)).toBe(false);
});

test("An API response during a question does not show results or change the step", async ({ page }) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => { release = resolve; });
  let started!: () => void;
  const requested = new Promise<void>((resolve) => { started = resolve; });
  await page.route("**/api/city-content?*", async (route) => {
    started(); await pending;
    await route.fulfill({ json: { results: [{ id: 1, title: "'t Stokpaardje", slug: "t-stokpaardje", city: "alkmaar", kind: "food_drink" }], has_more: false } }).catch(() => undefined);
  });
  await page.goto("/nl/ontdek");
  await page.locator("#city-select").selectOption("alkmaar");
  await requested;
  await page.evaluate(() => {
    const state = window as unknown as { flashSeen: boolean; flashObserver: MutationObserver };
    state.flashSeen = false;
    state.flashObserver = new MutationObserver(() => {
      if ([...document.querySelectorAll('[role="dialog"] h1')].some((el) => el.textContent?.includes("Dit past bij jouw keuzes")) || [...document.querySelectorAll('a[href*="t-stokpaardje"]')].some((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility === "visible")) state.flashSeen = true;
    });
    state.flashObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  await page.getByRole("radio", { name: /met gezin/i }).click();
  release();
  await expect(page.getByRole("radio", { name: /^nu\b/i })).toBeVisible();
  await expect(page).toHaveURL(/companion=gezin/);
  await page.getByRole("radio", { name: /^nu\b/i }).click();
  await expect(page.getByRole("radio", { name: /cultureel/i })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { flashSeen: boolean }).flashSeen)).toBe(false);
});

test("Ontdek continues while live city data is pending", async ({ page }) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => { release = resolve; });
  let requested!: () => void;
  const started = new Promise<void>((resolve) => { requested = resolve; });
  await page.route("**/api/city-content?*", async (route) => {
    requested();
    await pending;
    await route.fulfill({ json: { results: [{ id: 1, slug: "t-stokpaardje", title: "'t Stokpaardje", city: "alkmaar", kind: "food_drink", category: "Eten & drinken", tags: [] }], has_more: false } }).catch(() => undefined);
  });
  await page.goto("/nl/ontdek");
  await page.locator("#city-select").selectOption("alkmaar");
  await started;
  await expect(page.getByRole("radio", { name: /met gezin/i })).toBeVisible();
  await page.getByRole("radio", { name: /met gezin/i }).click();
  await page.getByRole("radio", { name: /^nu\b/i }).click();
  await page.getByRole("radio", { name: /eten & drinken/i }).click();
  await expect(page.getByRole("status").getByText(/uitjes worden geladen/i)).toBeVisible();
  release();
  await expect(page.getByRole("dialog").getByText("'t Stokpaardje", { exact: true })).toBeVisible();
});

test("Ontdek discards a pending live city when switching to a demo city", async ({ page }) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => { release = resolve; });
  let requested!: () => void;
  const started = new Promise<void>((resolve) => { requested = resolve; });
  await page.route("**/api/city-content?*", async (route) => {
    requested();
    await pending;
    await route.fulfill({ json: { results: [{ id: 1, title: "Late Alkmaar", city: "alkmaar", kind: "food_drink" }], has_more: false } }).catch(() => undefined);
  });
  await page.goto("/nl/ontdek");
  await page.locator("#city-select").selectOption("alkmaar");
  await started;
  await expect(page.getByRole("radio", { name: /met gezin/i })).toBeVisible();
  await page.goto("/nl/ontdek");
  await page.locator("#city-select").selectOption("almere");
  await page.getByRole("button", { name: /alle uitjes in Almere/i }).click();
  release();
  await expect(page.getByText("Demogegevens").first()).toBeVisible();
  await expect(page.getByText("Late Alkmaar")).toHaveCount(0);
});

async function chooseInspirationCity(page: Page, city: string) {
  const search = page.getByRole("combobox");
  await search.fill(city);
  await page.getByRole("option", { name: city, exact: true }).click();
}

test("Ontdek: city list, answers, preview, results and detail", async ({ page }) => {
  await page.goto("/nl/ontdek");
  const cities = page.locator("#city-select");
  for (const city of ["alkmaar", "amsterdam", "amersfoort", "harderwijk", "lelystad", "nijmegen", "haarlem"]) {
    await expect(cities.locator(`option[value="${city}"]`)).toHaveCount(1);
  }
  await cities.selectOption("alkmaar");
  await expect(page).toHaveURL(/city=alkmaar/);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("radio", { name: /met gezin/i }).click();
  await page.getByRole("radio", { name: /^nu\b/i }).click();
  await page.getByRole("radio", { name: /cultureel/i }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Testmuseum", { exact: true })).toBeVisible();
  await expect(dialog.getByText("'t Stokpaardje", { exact: true })).toHaveCount(0);
  await dialog.getByRole("button", { name: "Bekijk alle resultaten" }).click();
  await expect(page).toHaveURL(/companion=gezin.*moment=nu.*vibe=cultureel.*results=1/);
  await expect(page.getByText("Testmuseum", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  await page.getByRole("checkbox", { name: /Gratis/i }).check();
  await page.getByRole("button", { name: "Toepassen" }).click();
  await expect(page.getByText("'t Stokpaardje", { exact: true })).toHaveCount(0);
  await page.getByRole("link", { name: /Testmuseum/i }).first().click();
  await expect(page).toHaveURL(/\/ontdek\/testmuseum\?/);
});

test("Inspiratie: selected answers rank preview and survive results; live detail", async ({ page }) => {
  await page.goto("/nl/inspiratie");
  await chooseInspirationCity(page, "Alkmaar");
  await page.getByRole("radio", { name: /met gezin/i }).click();
  await page.getByRole("radio", { name: /^nu\b/i }).click();
  await page.getByRole("radio", { name: /cultureel/i }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Testmuseum", { exact: true })).toBeVisible();
  const titles = dialog.locator("a").filter({ hasText: /Testmuseum|'t Stokpaardje/ });
  await expect(titles.first()).toContainText("Testmuseum");
  await dialog.getByRole("button", { name: "Bekijk alle resultaten" }).click();
  await expect(page.getByText("Met gezin", { exact: false }).first()).toBeVisible();
  await expect(page.getByText("Testmuseum", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  await page.getByRole("checkbox", { name: /Gratis/i }).check();
  await page.getByRole("button", { name: "Toepassen" }).click();
  await expect(page.getByText("'t Stokpaardje", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Testmuseum", { exact: true }).first()).toBeVisible();
  await page.getByRole("link", { name: /Testmuseum/i }).first().click();
  await expect(page).toHaveURL(/\/ontdek\/testmuseum\?source=api/);
});

test("Inspiratie: city change, empty API city, error, and all outings", async ({ page }) => {
  await page.goto("/nl/inspiratie");
  await chooseInspirationCity(page, "Alkmaar");
  await chooseInspirationCity(page, "Amsterdam");
  await page.getByRole("button", { name: /Bekijk alle uitjes in Amsterdam/i }).click();
  await expect(page.getByText("'t Stokpaardje", { exact: true })).toHaveCount(0);
  await expect(page.getByText(/geen resultaten|geen uitjes|geen matches|geen suggesties/i).first()).toBeVisible();
  await page.goto("/nl/inspiratie");
  await chooseInspirationCity(page, "Amersfoort");
  await page.getByRole("button", { name: /Bekijk alle uitjes in Amersfoort/i }).click();
  await expect(page.getByRole("alert").filter({ hasText: "gegevensbron" })).toContainText("tijdelijk niet bereikbaar");
  await expect(page.getByText("'t Stokpaardje", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Kies een andere stad" }).click();
  await chooseInspirationCity(page, "Alkmaar");
  await page.getByRole("button", { name: /Bekijk alle uitjes in Alkmaar/i }).click();
  await expect(page.getByText("'t Stokpaardje", { exact: true }).first()).toBeVisible();
});

test("Ontdek: empty city, failure recovery and demo remain separate", async ({ page }) => {
  await page.goto("/nl/ontdek");
  await page.locator("#city-select").selectOption("amsterdam");
  await page.getByRole("button", { name: /alle uitjes in Amsterdam/i }).click();
  await expect(page.getByText(/geen resultaten|geen uitjes|geen matches|geen suggesties/i).first()).toBeVisible();
  await expect(page.getByText("'t Stokpaardje", { exact: true })).toHaveCount(0);
  await page.goto("/nl/ontdek");
  await page.locator("#city-select").selectOption("amersfoort");
  await page.getByRole("button", { name: /alle uitjes in Amersfoort/i }).click();
  await expect(page.getByRole("alert").getByText(/gegevens zijn tijdelijk niet beschikbaar/i)).toBeVisible();
  await page.getByRole("button", { name: "Opnieuw proberen" }).click();
  await expect(page.getByRole("alert").getByText(/gegevens zijn tijdelijk niet beschikbaar/i)).toBeVisible();
  await page.goto("/nl/ontdek");
  await page.locator("#city-select").selectOption("haarlem");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: /alle uitjes in Haarlem/i }).click();
  await expect(page.getByText("Demogegevens").first()).toBeVisible();
  await expect(page.getByText("'t Stokpaardje", { exact: true })).toHaveCount(0);
});

test("Inspiratie: demo city remains separate from live data", async ({ page }) => {
  await page.goto("/nl/inspiratie");
  await chooseInspirationCity(page, "Apeldoorn");
  await page.getByRole("button", { name: /Bekijk alle uitjes in Apeldoorn/i }).click();
  await expect(page.getByText("Demogegevens").first()).toBeVisible();
  await expect(page.getByText("'t Stokpaardje", { exact: true })).toHaveCount(0);
});
