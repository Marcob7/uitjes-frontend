import assert from "node:assert/strict";
import test from "node:test";
import { getCityContentEvents } from "./cityContent";
import { isCityContentCity } from "@/lib/cityContentCities";
import { findCity } from "@/lib/cityConfig";
import { buildExploreCards, filterCardsByResultFilters } from "@/components/city-explore/utils";
import { canShowOnDiscoverMap } from "@/components/city-explore/mapData";
import { getDiscoverUrlState } from "@/components/city-explore/discoverUrl";

const record = { id: 1, title: "'t Stokpaardje", slug: "t-stokpaardje", city: "alkmaar", kind: "food_drink", category: "Eten & drinken", venue: "'t Stokpaardje", summary: "Restaurant in Alkmaar.", is_free: false, image_url: null, latitude: null, longitude: null, start_at: null, end_at: null, rating_value: null, rating_max: null, review_count: null, price_note: null, tags: [] };

test("pilot cities and previously supported API cities remain selectable", () => {
  for (const city of ["alkmaar", "amsterdam", "amersfoort", "harderwijk", "lelystad", "nijmegen"]) assert.equal(isCityContentCity(city), true);
  assert.equal(findCity("Alkmaar")?.value, "alkmaar");
  assert.equal(findCity("Amsterdam")?.value, "amsterdam");
  assert.equal(isCityContentCity("apeldoorn"), false);
});

test("Alkmaar live restaurant is a food card without invented details or marker", async (t) => {
  const previous = globalThis.fetch;
  t.after(() => { globalThis.fetch = previous; });
  globalThis.fetch = async () => Response.json({ results: [record], has_more: false, next_offset: null });
  const events = await getCityContentEvents("alkmaar");
  const cards = buildExploreCards("events", events, "Alkmaar", "/images/fallback-walking.webp", false, "alkmaar");
  assert.equal(cards.length, 1);
  const card = cards[0];
  assert.equal(card.title, record.title);
  assert.equal(card.label, "Eten & drinken");
  assert.equal(card.kind, "food_drink");
  assert.equal(card.eventId, 1);
  assert.ok(card.image);
  assert.equal(card.imageAlt, "");
  assert.equal(card.price, undefined);
  assert.equal(card.time, "Tijd volgt");
  assert.equal(card.ratingValue, null);
  assert.equal(card.ratingMax, null);
  assert.equal(card.reviewCount, null);
  assert.equal(canShowOnDiscoverMap(card), false);
  assert.equal(canShowOnDiscoverMap({ ...card, latitude: 52.6, longitude: 4.7 }), true);
  assert.deepEqual(filterCardsByResultFilters(cards, ["food_drink"]), cards);
  assert.deepEqual(filterCardsByResultFilters(cards, ["outings"]), []);
  assert.deepEqual(filterCardsByResultFilters(cards, ["free"]), []);
});

test("Amsterdam empty API response stays empty, and failure propagates", async (t) => {
  const previous = globalThis.fetch;
  const warn = console.warn;
  t.after(() => { globalThis.fetch = previous; console.warn = warn; });
  globalThis.fetch = async () => Response.json({ results: [], has_more: false, next_offset: null });
  const events = await getCityContentEvents("amsterdam");
  assert.deepEqual(buildExploreCards("events", events, "Amsterdam", "", false, "amsterdam"), []);
  globalThis.fetch = async () => new Response(null, { status: 503 });
  console.warn = () => {};
  await assert.rejects(getCityContentEvents("amsterdam"), /503/);
});

test("pilot city URLs open results and planner remains accessible", () => {
  assert.equal(getDiscoverUrlState(new URLSearchParams("city=alkmaar"), "alkmaar", true).isResultsOpen, true);
  assert.equal(getDiscoverUrlState(new URLSearchParams("city=alkmaar&planner=1"), "alkmaar", true).isResultsOpen, false);
  assert.equal(getDiscoverUrlState(new URLSearchParams("city=nijmegen"), "nijmegen").isResultsOpen, false);
});
