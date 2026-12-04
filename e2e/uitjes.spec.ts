import { expect, test } from "@playwright/test";

test("English outings exposes loading before an empty API result", async ({ page }) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/api/city-content?*", async (route) => {
    await pending;
    await route.fulfill({ json: { results: [], has_more: false } }).catch(() => undefined);
  });
  await page.goto("/en/uitjes");
  await expect(page.getByRole("status").filter({ hasText: "Loading results" })).toBeVisible();
  release();
  await expect(page.getByText("No results found")).toBeVisible();
});

for (const failure of ["offline", "500"] as const) {
  test(`English outings recovers from ${failure} without demo fallback`, async ({ page }) => {
    let recovering = false;
    await page.route("**/api/city-content?*", async (route) => {
      if (!recovering) {
        if (failure === "offline") return route.abort("failed");
        return route.fulfill({ status: 500, json: {} });
      }
      return route.fulfill({ json: { results: [{ id: 21, slug: "recovered", title: "Recovered restaurant", kind: "food_drink", city: "alkmaar", tags: [] }], has_more: false } });
    });
    await page.goto("/en/uitjes");
    await expect(page.getByRole("alert").filter({ hasText: "temporarily unavailable" })).toBeVisible();
    await expect(page.getByText("Recovered restaurant")).toHaveCount(0);
    await expect(page.getByText(/dummy selectie|demo data/i)).toHaveCount(0);
    recovering = true;
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByText("Recovered restaurant")).toBeVisible();
  });
}

test("Uitjes uses bounded food queries, pages, live detail and separate demo", async ({ page }) => {
  const requests: URL[] = [];
  await page.route("**/api/city-content?*", async (route) => {
    const url = new URL(route.request().url()); requests.push(url);
    const offset = Number(url.searchParams.get("offset"));
    await route.fulfill({ json: { count: 13, has_more: offset === 0, next_offset: offset === 0 ? 12 : null, results: [{ id: offset + 1, title: offset ? "Tweede pagina" : "Live restaurant", slug: "live-restaurant", city: "alkmaar", kind: "food_drink", category: null, tags: [] }] } });
  });
  await page.goto("/nl/uitjes?query=restaurant");
  await expect(page.locator('a[href^="/nl/ontdek/live-restaurant?"]')).toHaveAttribute("href", /\/nl\/ontdek\/live-restaurant\?source=api&city=alkmaar/);
  expect(requests[0].searchParams.get("type")).toBe("food_drink");
  expect(requests[0].searchParams.get("query")).toBe("restaurant");
  expect(requests[0].searchParams.get("limit")).toBe("12");
  await page.getByRole("button", { name: "Volgende" }).click();
  await expect(page.getByText("Tweede pagina")).toBeVisible();
  expect(requests.at(-1)?.searchParams.get("offset")).toBe("12");
  await page.getByRole("link", { name: "Bekijk voorbeelden" }).click();
  await expect(page.getByText(/kleine dummy selectie/i)).toBeVisible();
  await expect(page.getByText("Tweede pagina")).toHaveCount(0);
});

test("Uitjes distinguishes empty and failed API responses and retries", async ({ page }) => {
  let fail = true;
  await page.route("**/api/city-content?*", async (route) => {
    if (fail) return route.fulfill({ status: 504, json: {} });
    return route.fulfill({ json: { results: [], has_more: false, next_offset: null } });
  });
  await page.goto("/nl/uitjes");
  await expect(page.getByRole("alert").filter({ hasText: "tijdelijk niet beschikbaar" })).toBeVisible();
  fail = false;
  await page.getByRole("button", { name: "Opnieuw proberen" }).click();
  await expect(page.getByText("Geen resultaten gevonden")).toBeVisible();
});

test("Uitjes ignores an older search when a newer search finishes first", async ({ page }) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => { release = resolve; });
  let started!: () => void;
  const requested = new Promise<void>((resolve) => { started = resolve; });
  await page.route("**/api/city-content?*", async (route) => {
    const query = new URL(route.request().url()).searchParams.get("query");
    if (query === "oud") { started(); await pending; }
    await route.fulfill({ json: { results: [{ id: query === "oud" ? 1 : 2, slug: query, title: query === "oud" ? "Oud resultaat" : "Nieuw resultaat", kind: "food_drink" }], has_more: false } }).catch(() => undefined);
  });
  await page.goto("/nl/uitjes?query=oud");
  await requested;
  await page.getByLabel("Zoeken", { exact: true }).fill("nieuw");
  await page.getByRole("button", { name: "Zoeken", exact: true }).click();
  await expect(page.getByText("Nieuw resultaat")).toBeVisible();
  release();
  await expect(page.getByText("Oud resultaat")).toHaveCount(0);
});
