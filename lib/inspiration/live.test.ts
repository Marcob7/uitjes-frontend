import assert from "node:assert/strict";
import test from "node:test";
import { normalizeCityContentItem, getCityContentByCity } from "@/lib/api/cityContent";
import { getLiveInspirationResults, preferenceScore } from "./live";
import { getInspirationFlowResults } from "./cityContentMapper";

const now = new Date("2027-01-04T12:00:00Z");
const restaurant = normalizeCityContentItem({ id: 1, title: "'t Stokpaardje", slug: "t-stokpaardje", city: "alkmaar", kind: "food_drink", category: "Eten & drinken", is_free: false, tags: [], start_at: null });
const unknown = normalizeCityContentItem({ id: 2, title: "Onbekend", slug: "onbekend", city: "alkmaar", kind: "activity", tags: [], is_free: null });

test("Alkmaar uses real results, safe detail link, deduplication and soft preferences", () => {
  const results = getLiveInspirationResults([unknown, restaurant, restaurant], "alkmaar", { audience: "gezin", moment: "weekend", vibe: "eten-drinken" }, [], now);
  assert.deepEqual(results.map((result) => result.title), ["'t Stokpaardje"]);
  assert.equal(results[0].href, "/ontdek/t-stokpaardje?source=api&city=alkmaar");
  assert.deepEqual(results[0].tags, []);
  assert.equal(results[0].ratingValue, null);
  assert.equal(results[0].latitude, null);
  assert.equal(getLiveInspirationResults([unknown], "alkmaar", {}, [], now)[0].category, "overig");
  assert.equal(preferenceScore(unknown, { audience: "gezin", moment: "weekend", vibe: "relaxed" }, now), 0);
});

test("hard filters require positive evidence, while OR within a group remains supported", () => {
  const items = [restaurant, unknown];
  assert.deepEqual(getLiveInspirationResults(items, "alkmaar", {}, ["food_drink"], now).map((r) => r.title), [restaurant.title]);
  assert.deepEqual(getLiveInspirationResults(items, "alkmaar", {}, ["outings"], now).map((r) => r.title), [unknown.title]);
  assert.equal(getLiveInspirationResults(items, "alkmaar", {}, ["free"], now).length, 0);
  assert.equal(getLiveInspirationResults(items, "alkmaar", {}, ["now"], now).length, 0);
  assert.equal(getLiveInspirationResults(items, "alkmaar", {}, ["food_drink", "outings"], now).length, 2);
  const free = normalizeCityContentItem({ id: 3, title: "Gratis", city: "alkmaar", kind: "activity", is_free: true });
  assert.equal(getLiveInspirationResults([free], "alkmaar", {}, ["free"], now).length, 1);
});

test("confirmed preferences and dates contribute only when they match", () => {
  const tomorrow = new Date(now); tomorrow.setDate(tomorrow.getDate() + 1);
  const nextWeek = new Date(now); nextWeek.setDate(nextWeek.getDate() + 7);
  const match = normalizeCityContentItem({ id: 4, title: "Sport", city: "alkmaar", kind: "activity", category: "Sport", tags: ["gezin"], start_at: tomorrow.toISOString(), end_at: null });
  const later = { ...match, startAt: nextWeek.toISOString() };
  assert.equal(preferenceScore(match, { audience: "gezin", moment: "morgen", vibe: "actief" }, now), 3);
  assert.equal(preferenceScore(later, { audience: "gezin", moment: "morgen", vibe: "actief" }, now), 2);
  assert.equal(preferenceScore(unknown, { audience: "gezin", moment: "morgen", vibe: "actief" }, now), 0);
  const running = { ...match, startAt: new Date(now.getTime() - 1000).toISOString(), endAt: new Date(now.getTime() + 1000).toISOString() };
  assert.equal(getLiveInspirationResults([running], "alkmaar", { moment: "nu" }, ["now"], now).length, 1);
  assert.equal(getLiveInspirationResults([match], "alkmaar", { moment: "nu" }, [], now).length, 1);
  assert.equal(getLiveInspirationResults([match], "alkmaar", { moment: "nu" }, ["now"], now).length, 0);
  assert.equal(getLiveInspirationResults([match], "alkmaar", {}, ["culture"], now).length, 0);
  assert.equal(getLiveInspirationResults([match], "alkmaar", {}, ["active"], now).length, 1);
});

test("Amsterdam empty results and demo data remain separate", () => {
  assert.deepEqual(getLiveInspirationResults([restaurant], "amsterdam"), []);
  assert.deepEqual(getInspirationFlowResults([], false), []);
  assert.ok(getInspirationFlowResults([], true).length > 0);
});

test("city-scoped live request returns only API records and propagates errors", async (t) => {
  const previous = globalThis.fetch;
  const warn = console.warn;
  t.after(() => { globalThis.fetch = previous; console.warn = warn; });
  console.warn = () => {};
  let requested = "";
  globalThis.fetch = async (input) => { requested = String(input); return Response.json({ results: [{ id: 1, title: restaurant.title, city: "alkmaar", kind: "food_drink", slug: restaurant.slug }], has_more: false }); };
  const items = await getCityContentByCity("alkmaar", { throwOnError: true });
  assert.equal(new URL(requested).searchParams.get("city"), "alkmaar");
  assert.equal(getLiveInspirationResults(items, "alkmaar").length, 1);
  globalThis.fetch = async () => Response.json({ results: [] });
  assert.deepEqual(await getCityContentByCity("amsterdam", { throwOnError: true }), []);
  globalThis.fetch = async () => new Response(null, { status: 504 });
  await assert.rejects(getCityContentByCity("alkmaar", { throwOnError: true }), { name: "CityContentTimeoutError" });
  globalThis.fetch = async () => { throw new Error("offline"); };
  await assert.rejects(getCityContentByCity("alkmaar", { throwOnError: true }), /offline/);
});


test("cancelled previous city lookup cannot supply a new city result", async (t) => {
  const previous = globalThis.fetch;
  const warn = console.warn;
  t.after(() => { globalThis.fetch = previous; console.warn = warn; });
  console.warn = () => {};
  globalThis.fetch = async (input, init) => {
    if (new URL(String(input)).searchParams.get("city") === "alkmaar") {
      return new Promise((_resolve, reject) => init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")), { once: true }));
    }
    return Response.json({ results: [] });
  };
  const controller = new AbortController();
  const old = getCityContentByCity("alkmaar", { throwOnError: true, signal: controller.signal });
  controller.abort();
  const newest = await getCityContentByCity("amsterdam", { throwOnError: true });
  await assert.rejects(old, { name: "AbortError" });
  assert.deepEqual(newest, []);
});
