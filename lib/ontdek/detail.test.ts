import assert from "node:assert/strict";
import test from "node:test";
import { getCityContentById, getCityContentBySlug } from "@/lib/api/cityContent";
import { getExploreDetail } from "./detail";
import { buildExploreCards } from "@/components/city-explore/utils";
import type { BackendEvent } from "@/components/city-explore/types";

const real = { id: 1, slug: "t-stokpaardje", title: "'t Stokpaardje", city: "alkmaar", kind: "food_drink", category_label: "Eten & drinken", address: "Vrouwenstraat 1", description: "Restaurant aan de Vrouwenstraat 1 in Alkmaar.", source_url: "https://stokpaardjealkmaar.nl/", rating_value: null, review_count: null, rating_max: null, image_url: null, latitude: null, longitude: null, start_at: null, end_at: null, is_free: false };

test("public id and slug responses preserve real detail and unknown fields", async (t) => {
  const previous = globalThis.fetch;
  const urls: string[] = [];
  t.after(() => { globalThis.fetch = previous; });
  globalThis.fetch = async (url) => { urls.push(String(url)); return Response.json(real); };
  assert.equal((await getCityContentById("1"))?.title, real.title);
  assert.equal((await getCityContentBySlug(real.slug))?.id, 1);
  const detail = await getExploreDetail(real.slug, "alkmaar", "api");
  assert.equal(detail?.practical.address, real.address);
  assert.equal(detail?.aboutText, real.description);
  assert.equal(detail?.practical.pricing, "Prijs onbekend");
  assert.equal(detail?.practical.openingHours, undefined);
  assert.equal(detail?.latitude, null);
  assert.equal(detail?.ratingValue, null);
  assert.equal(detail?.reviewCount, null);
  assert.equal(detail?.links?.sourceUrl, real.source_url);
  assert.equal(detail?.heroImageAlt, "");
  assert.deepEqual(detail?.reasons, []);
  assert.ok(urls.some((url) => url.endsWith("/api/events/1/")));
  assert.ok(urls.some((url) => url.endsWith("/api/events/by-slug/t-stokpaardje/")));
});

test("API record wins a mock slug collision; draft or missing API record stays hidden", async (t) => {
  const previous = globalThis.fetch;
  t.after(() => { globalThis.fetch = previous; });
  globalThis.fetch = async () => Response.json({ ...real, slug: "food-market-grote-markt", title: "Echte API locatie" });
  assert.equal((await getExploreDetail("food-market-grote-markt", "haarlem"))?.title, "Echte API locatie");
  globalThis.fetch = async () => new Response(null, { status: 404 });
  assert.equal(await getCityContentById("2"), null);
  assert.equal(await getCityContentBySlug("irodion"), null);
  assert.equal(await getExploreDetail("food-market-grote-markt", "alkmaar", "api"), null);
  assert.equal(await getExploreDetail("food-market-grote-markt", "haarlem", "api"), null);
  assert.equal((await getExploreDetail("food-market-grote-markt", "haarlem"))?.title, "Food Market Grote Markt");
  assert.equal(await getExploreDetail("nonexistent", "alkmaar"), null);
});

test("detail failure and timeout never turn into demo data", async (t) => {
  const previous = globalThis.fetch;
  t.after(() => { globalThis.fetch = previous; });
  globalThis.fetch = async () => { throw new TypeError("network unavailable"); };
  await assert.rejects(getExploreDetail("food-market-grote-markt", "haarlem"), /network unavailable/);
  globalThis.fetch = async (_url, init) => new Promise((_resolve, reject) => init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")), { once: true }));
  await assert.rejects(getCityContentById("1", 10), { name: "CityContentTimeoutError" });
  await assert.rejects(getCityContentBySlug("t-stokpaardje", 10), { name: "CityContentTimeoutError" });
});

test("live discover navigation carries slug and authoritative API context", () => {
  const event: BackendEvent = { id: 1, slug: "t-stokpaardje", title: real.title, city: "alkmaar", venue: null, start_at: null, end_at: null, date_text: null, is_ongoing: false, is_free: false, price_min: null, source_url: null };
  const href = buildExploreCards("events", [event], "Alkmaar", "", false, "alkmaar")[0].href;
  assert.equal(href, "/ontdek/t-stokpaardje?source=api&city=alkmaar");
});
