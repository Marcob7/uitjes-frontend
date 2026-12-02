import assert from "node:assert/strict";
import test from "node:test";

import { buildCityContentQuery, getCityContentByCity, getCityContentBySlug, normalizeCityContentItem } from "./cityContent";

test("city-content query serializes a city and pagination in the established order", () => {
  assert.equal(
    buildCityContentQuery({ city: "apeldoorn", limit: 20, offset: 0 }),
    "city=apeldoorn&limit=20&offset=0",
  );
});

test("city-content query serializes filters and encodes special characters", () => {
  assert.equal(
    buildCityContentQuery({
      city: "Den Haag",
      type: "food_drink",
      query: "koffie & taart",
      terms: ["kinderen", "gratis"],
    }),
    "city=Den+Haag&type=food_drink&query=koffie+%26+taart&terms=kinderen%2Cgratis",
  );
});

test("city-content query omits empty optional values while retaining zero pagination", () => {
  assert.equal(
    buildCityContentQuery({ city: "", query: "", terms: [], limit: 0, offset: 0 }),
    "limit=0&offset=0",
  );
});

test("city-content callers can preserve a failed request as an error instead of an empty list", async (t) => {
  const originalFetch = globalThis.fetch;
  const originalConsoleWarn = console.warn;
  const failedResponse = new Response(JSON.stringify({ detail: "Unavailable" }), {
    status: 503,
    headers: { "content-type": "application/json" },
  });

  globalThis.fetch = async () => failedResponse.clone();
  console.warn = () => {};
  t.after(() => {
    globalThis.fetch = originalFetch;
    console.warn = originalConsoleWarn;
  });

  await assert.rejects(
    getCityContentByCity("nijmegen", { throwOnError: true }),
    /GET .* failed: 503/,
  );
});


test("review links prefer safe rating_url and fall back safely", () => {
  const primary = "https://reviews.example/primary";
  const fallback = "https://reviews.example/legacy";
  assert.equal(normalizeCityContentItem({ rating_url: primary, reviews_href: fallback }).reviewsHref, primary);
  assert.equal(normalizeCityContentItem({ reviews_href: fallback }).reviewsHref, fallback);
  assert.equal(normalizeCityContentItem({ rating_url: "javascript:alert(1)", reviews_href: fallback }).reviewsHref, fallback);
  for (const bad of ["javascript:alert(1)", "data:text/html,x", "//evil.example", "https://user:pass@example.com/", "https://example.com/\nother"]) {
    assert.equal(normalizeCityContentItem({ rating_url: bad, reviews_href: bad }).reviewsHref, null);
  }
  assert.equal(normalizeCityContentItem({}).reviewsHref, null);
});

test("rating scale remains unknown unless explicitly supplied", () => {
  const missing = normalizeCityContentItem({ rating_value: "8.6", address: null, description: null });
  assert.equal(missing.ratingMax, null);
  assert.equal(missing.ratingValue, 8.6);
  assert.equal(missing.address, null);
  assert.equal(missing.description, null);
  const five = normalizeCityContentItem({ rating_value: "4.6", rating_max: "5.00", address: "Markt 1", description: "Details" });
  assert.equal(five.ratingMax, 5);
  assert.equal(five.ratingValue, 4.6);
  assert.equal(five.address, "Markt 1");
  assert.equal(five.description, "Details");
  assert.equal(normalizeCityContentItem({ rating_value: "8.6", rating_max: 10 }).ratingMax, 10);
  assert.equal(normalizeCityContentItem({ rating_value: "8.6", rating_max: 10 }).ratingValue, 8.6);
  assert.equal(normalizeCityContentItem({ rating_value: "8.6", rating_max: 5 }).ratingValue, null);
});


test("public pilot contract preserves identifiers, category and missing values", () => {
  // Representative response shape observed from city-content and event detail.
  const item = normalizeCityContentItem({ id: 1, slug: "t-stokpaardje", title: "'t Stokpaardje", city: "alkmaar", kind: "food_drink", category: "Eten & drinken", address: "Vrouwenstraat 1", description: "Restaurant aan de Vrouwenstraat 1 in Alkmaar.", is_free: false, image_url: null, latitude: null, longitude: null, rating_value: null, rating_max: null, start_at: null, end_at: null, tags: [] });
  assert.equal(item.id, 1);
  assert.equal(item.slug, "t-stokpaardje");
  assert.equal(item.city, "alkmaar");
  assert.equal(item.kind, "food_drink");
  assert.equal(item.category, "Eten & drinken");
  assert.equal(item.address, "Vrouwenstraat 1");
  assert.ok(item.description);
  assert.equal(item.isFree, false);
  for (const value of [item.imageUrl, item.latitude, item.longitude, item.ratingValue, item.ratingMax, item.startAt, item.endAt]) assert.equal(value, null);
});

test("city-content pagination fetches every page", async (t) => {
  const previous = globalThis.fetch;
  const calls: string[] = [];
  globalThis.fetch = async (input) => {
    calls.push(String(input));
    const second = String(input).includes("offset=1");
    return Response.json({ results: [{ id: second ? 2 : 1 }], has_more: !second, next_offset: second ? null : 1 });
  };
  t.after(() => { globalThis.fetch = previous; });
  const items = await getCityContentByCity("alkmaar", { throwOnError: true });
  assert.deepEqual(items.map((item) => item.id), [1, 2]);
  assert.equal(calls.length, 2);
});

test("a failed API request is not retried against a different backend", async (t) => {
  const previous = globalThis.fetch;
  const warn = console.warn;
  let calls = 0;
  globalThis.fetch = async () => { calls++; throw new Error("offline"); };
  console.warn = () => {};
  t.after(() => { globalThis.fetch = previous; console.warn = warn; });
  await assert.rejects(getCityContentByCity("alkmaar", { throwOnError: true }), /offline/);
  assert.equal(calls, 1);
});


test("event detail distinguishes an unavailable API from a missing slug", async (t) => {
  const previous = globalThis.fetch;
  t.after(() => { globalThis.fetch = previous; });
  globalThis.fetch = async () => new Response(null, { status: 404 });
  assert.equal(await getCityContentBySlug("missing"), null);
  globalThis.fetch = async () => new Response(null, { status: 503 });
  await assert.rejects(getCityContentBySlug("unavailable"), /503/);
});


test("slow city response succeeds within its deadline", async (t) => {
  const previous = globalThis.fetch;
  t.after(() => { globalThis.fetch = previous; });
  globalThis.fetch = async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
    return Response.json({ results: [{ id: 1, title: "'t Stokpaardje" }] });
  };
  const items = await getCityContentByCity("alkmaar", { throwOnError: true, timeoutMs: 500 });
  assert.equal(items[0].title, "'t Stokpaardje");
});

test("timeout and cancellation remain distinct and retry can succeed", async (t) => {
  const previous = globalThis.fetch;
  const previousWarn = console.warn;
  t.after(() => { globalThis.fetch = previous; console.warn = previousWarn; });
  console.warn = () => {};
  let calls = 0;
  globalThis.fetch = async (_url, init) => {
    calls++;
    if (calls === 3) return Response.json({ results: [{ id: 1 }] });
    return new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")), { once: true });
    });
  };
  await assert.rejects(getCityContentByCity("alkmaar", { throwOnError: true, timeoutMs: 10 }), { name: "CityContentTimeoutError" });
  const controller = new AbortController();
  const cancelled = getCityContentByCity("alkmaar", { throwOnError: true, timeoutMs: 500, signal: controller.signal });
  controller.abort();
  await assert.rejects(cancelled, { name: "AbortError" });
  assert.equal((await getCityContentByCity("alkmaar", { throwOnError: true, timeoutMs: 500 }))[0].id, 1);
  assert.equal(calls, 3);
});

test("gateway timeout is distinct from a network failure and an empty response", async (t) => {
  const previous = globalThis.fetch;
  const previousWarn = console.warn;
  t.after(() => { globalThis.fetch = previous; console.warn = previousWarn; });
  console.warn = () => {};
  globalThis.fetch = async () => new Response(null, { status: 504 });
  await assert.rejects(getCityContentByCity("alkmaar", { throwOnError: true }), { name: "CityContentTimeoutError" });
  globalThis.fetch = async () => { throw new TypeError("network unavailable"); };
  await assert.rejects(getCityContentByCity("alkmaar", { throwOnError: true }), { name: "TypeError" });
  globalThis.fetch = async () => Response.json({ results: [] });
  assert.deepEqual(await getCityContentByCity("amsterdam", { throwOnError: true }), []);
});
