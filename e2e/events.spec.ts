import { expect, test } from "@playwright/test";

test("Events requests bounded event records and links to live details", async ({ page }) => {
  const requests: URL[] = [];
  await page.route("**/api/city-content?*", async (route) => {
    const url = new URL(route.request().url()); requests.push(url);
    const offset = Number(url.searchParams.get("offset"));
    await route.fulfill({ json: { has_more: offset === 0, next_offset: offset === 0 ? 12 : null, results: [{ id: offset + 1, title: offset ? "Tweede evenement" : "Concert", slug: "concert", city: "alkmaar", kind: "event", start_at: null }] } });
  });
  await page.goto("/nl/events?q=concert");
  await expect(page.getByRole("heading", { name: "Concert" })).toBeVisible();
  await expect(page.locator('a[href^="/nl/ontdek/concert?"]')).toHaveAttribute("href", /source=api&city=alkmaar/);
  expect(requests[0].searchParams.get("type")).toBe("event");
  expect(requests[0].searchParams.get("query")).toBe("concert");
  expect(requests[0].searchParams.get("limit")).toBe("12");
  await page.getByRole("button", { name: "Volgende" }).click();
  await expect(page.getByText("Tweede evenement")).toBeVisible();
  expect(requests.at(-1)?.searchParams.get("offset")).toBe("12");
});

test("Events reports API errors and empty results separately", async ({ page }) => {
  let failing = true;
  await page.route("**/api/city-content?*", async (route) => {
    if (failing) return route.fulfill({ status: 504, json: {} });
    return route.fulfill({ json: { results: [], has_more: false } });
  });
  await page.goto("/en/events");
  await expect(page.getByText("Events are temporarily unavailable.")).toBeVisible();
  failing = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("No published events found.")).toBeVisible();
});

test("Events ignores the response of an older search", async ({ page }) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => { release = resolve; });
  let started!: () => void;
  const requested = new Promise<void>((resolve) => { started = resolve; });
  await page.route("**/api/city-content?*", async (route) => {
    const query = new URL(route.request().url()).searchParams.get("query");
    if (query === "oud") { started(); await pending; }
    await route.fulfill({ json: { results: [{ id: query === "oud" ? 1 : 2, slug: query, title: query === "oud" ? "Oud concert" : "Nieuw concert", kind: "event" }], has_more: false } }).catch(() => undefined);
  });
  await page.goto("/nl/events?q=oud");
  await requested;
  await page.getByLabel("Zoek evenementen").fill("nieuw");
  await page.getByRole("button", { name: "Zoeken", exact: true }).click();
  await expect(page.getByText("Nieuw concert")).toBeVisible();
  release();
  await expect(page.getByText("Oud concert")).toHaveCount(0);
});
