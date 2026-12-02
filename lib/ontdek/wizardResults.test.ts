import assert from "node:assert/strict";
import test from "node:test";
import { normalizeCityContentItem } from "@/lib/api/cityContent";
import { mapCityContentToBackendEvent } from "./cityContent";
import { buildExploreCards, filterCardsByPlannerProgress, filterCardsByResultFilters } from "@/components/city-explore/utils";
import { HAARLEM_DUMMY_EVENTS } from "@/components/city-explore/data";
import { getDiscoverUrlState, getDiscoverPlannerStepCount } from "@/components/city-explore/discoverUrl";
import { selectDiscoverCards } from "./wizardResults";
import { getLiveInspirationResults } from "@/lib/inspiration/live";

// Public city-content payload observed for the published pilot; nulls are intentional.
const payload = { id: 1, slug: "t-stokpaardje", title: "'t Stokpaardje", city: "alkmaar", kind: "food_drink", category: "Eten & drinken", summary: "Restaurant in Alkmaar.", description: "Restaurant aan de Vrouwenstraat 1 in Alkmaar.", image_url: null, venue: "'t Stokpaardje", address: "Vrouwenstraat 1", latitude: null, longitude: null, price_note: null, is_free: false, start_at: null, end_at: null, source_url: "https://stokpaardjealkmaar.nl/", ticket_url: null, reservation_url: null, rating_value: null, review_count: null, rating_source: null, rating_max: null, rating_url: null, rating_last_checked_at: null, tags: [] };
const normalized = normalizeCityContentItem(payload);
const cards = buildExploreCards("events", [mapCityContentToBackendEvent(normalized, "alkmaar")], "Alkmaar", "", false, "alkmaar");

test("complete Alkmaar wizard answers preserve a matching restaurant in preview and results", () => {
  for (const companion of ["solo", "date", "gezin", "vrienden"]) {
    for (const moment of ["nu", "vanavond", "morgen", "weekend"]) {
      const state = getDiscoverUrlState(new URLSearchParams(`city=alkmaar&companion=${companion}&moment=${moment}&vibe=eten-drinken&results=1`), "alkmaar");
      const completed = getDiscoverPlannerStepCount(state.plannerSelections);
      assert.equal(completed, 3);
      const preview = selectDiscoverCards(cards, state.plannerSelections, 3, [], true);
      const results = selectDiscoverCards(cards, state.plannerSelections, completed, state.resultFilters, true);
      assert.equal(preview[0]?.title, payload.title, `${companion}/${moment}`);
      assert.equal(results[0]?.title, payload.title, `${companion}/${moment}`);
      assert.equal(results[0]?.href, "/ontdek/t-stokpaardje?source=api&city=alkmaar");
      assert.equal(results[0]?.ratingValue, null);
      assert.equal(results[0]?.price, undefined);
      assert.equal(results[0]?.latitude, null);
    }
  }
});

test("explicit hard filters still exclude unsupported or conflicting properties", () => {
  const selections = { companion: "solo", moment: "nu", vibe: "eten-drinken" } as const;
  assert.equal(selectDiscoverCards(cards, selections, 3, ["food_drink"], true).length, 1);
  for (const hard of ["outings", "free", "now", "evening"] as const) assert.deepEqual(selectDiscoverCards(cards, selections, 3, [hard], true), []);
});

test("the separate inspiration wizard keeps limited live payload for all answers", () => {
  for (const audience of ["solo", "date", "gezin", "vrienden"]) {
    for (const moment of ["nu", "vanavond", "weekend", "later"]) {
      const results = getLiveInspirationResults([normalized], "alkmaar", { audience, moment, vibe: "eten-drinken" });
      assert.equal(results[0]?.title, payload.title, `${audience}/${moment}`);
    }
  }
});

test("demo wizard retains its original hard matching and result filters", () => {
  const demo = buildExploreCards("events", HAARLEM_DUMMY_EVENTS, "Haarlem", "", true, "haarlem");
  const choices = { companion: "date", moment: "vanavond", vibe: "eten-drinken" } as const;
  const expected = filterCardsByResultFilters(filterCardsByPlannerProgress(demo, choices, 3), ["food_drink"]);
  assert.deepEqual(selectDiscoverCards(demo, choices, 3, ["food_drink"], false), expected);
});
