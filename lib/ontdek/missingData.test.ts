import assert from "node:assert/strict";
import test from "node:test";
import { normalizeCityContentItem } from "@/lib/api/cityContent";
import { mapCityContentToBackendEvent } from "./cityContent";
import { mapCityContentToExploreDetail } from "@/lib/exploreDetailData";
import { canShowOnDiscoverMap } from "@/components/city-explore/mapData";
import { buildExploreCards } from "@/components/city-explore/utils";
import { getDetailRouteHref } from "./route";
import { mapCityContentToInspirationResult } from "@/lib/inspiration/cityContentMapper";

test("numeric zero and false remain distinct from unknown and invalid values", () => {
  const missing = normalizeCityContentItem({ is_free: null, latitude: " ", longitude: false, price_min: null, rating_value: null, review_count: null });
  assert.equal(missing.isFree, null);
  assert.equal(missing.latitude, null);
  assert.equal(missing.longitude, null);
  assert.equal(missing.priceMin, null);
  assert.equal(missing.ratingValue, null);
  assert.equal(missing.reviewCount, null);
  const zero = normalizeCityContentItem({ is_free: false, latitude: 0, longitude: 0, price_min: 0, rating_value: 0, review_count: 0 });
  assert.equal(zero.isFree, false);
  assert.equal(normalizeCityContentItem({ is_free: "unknown" }).isFree, null);
  assert.equal(normalizeCityContentItem({ is_free: "0" }).isFree, false);
  assert.equal(zero.latitude, 0);
  assert.equal(zero.longitude, 0);
  assert.equal(zero.priceMin, 0);
  assert.equal(zero.ratingValue, 0);
  assert.equal(zero.reviewCount, 0);
  assert.equal(mapCityContentToBackendEvent(zero, "alkmaar").price_min, 0);
});

test("live cards without coordinates remain visible as results but have no map marker", () => {
  const item = normalizeCityContentItem({ id: null, title: "Restaurant", city: "alkmaar", kind: "food_drink", latitude: null, longitude: null });
  const card = buildExploreCards("events", [mapCityContentToBackendEvent(item, "alkmaar")], "Alkmaar", "", false)[0];
  assert.equal(card.title, "Restaurant");
  assert.equal(card.description, undefined);
  assert.equal(card.distance, undefined);
  assert.equal(card.price, undefined);
  assert.equal(card.ratingValue, null);
  assert.deepEqual(buildExploreCards("restaurants", [], "Alkmaar", "", false), []);
  const known = buildExploreCards("events", [{ ...mapCityContentToBackendEvent(item, "alkmaar"), walk_minutes: 8, summary: "Bekende omschrijving" }], "Alkmaar", "", false)[0];
  assert.equal(known.distance, "8 min lopen");
  assert.equal(known.description, "Bekende omschrijving");
  assert.ok(buildExploreCards("restaurants", [], "Alkmaar", "", true).length > 0);
  assert.equal(canShowOnDiscoverMap(card), false);
  assert.equal(canShowOnDiscoverMap({ ...card, latitude: 0, longitude: 0 }), true);
  assert.equal(canShowOnDiscoverMap({ ...card, latitude: 91, longitude: 0 }), false);
  assert.equal(canShowOnDiscoverMap({ ...card, isLive: false, eventId: null }), true);
  assert.equal(canShowOnDiscoverMap({ ...card, isLive: true, eventId: null }), false);
  assert.equal(mapCityContentToInspirationResult(item)?.description, "");
});

test("live directions require a real address or valid coordinates", () => {
  assert.equal(getDetailRouteHref({ isApi: true, city: "Alkmaar", venue: "Café" }), null);
  assert.match(getDetailRouteHref({ isApi: true, address: "Vrouwenstraat 1", city: "Alkmaar" })!, /Vrouwenstraat%201%2C%20Alkmaar/);
  assert.match(getDetailRouteHref({ isApi: true, latitude: 0, longitude: 0 })!, /0%2C%200/);
  assert.equal(getDetailRouteHref({ isApi: true, latitude: 100, longitude: 0 }), null);
  assert.ok(getDetailRouteHref({ venue: "Demo", city: "Haarlem" }));
});

test("missing detail data stays unknown, known address survives", () => {
  const unknown = mapCityContentToExploreDetail(normalizeCityContentItem({ title: "Voorbeeld", city: "alkmaar", is_free: false }), "voorbeeld");
  assert.equal(unknown.practical.address, undefined);
  assert.equal(unknown.practical.pricing, "Prijs onbekend");
  assert.equal(unknown.practical.openingHours, undefined);
  assert.equal(unknown.calendar, undefined);
  assert.equal(unknown.links?.sourceUrl, null);
  assert.equal(unknown.links?.ticketUrl, null);
  assert.equal(unknown.links?.reservationUrl, null);
  const known = mapCityContentToExploreDetail(normalizeCityContentItem({ title: "Voorbeeld", address: "Markt 1", start_at: "2027-01-02T10:00:00Z" }), "voorbeeld");
  assert.equal(known.practical.address, "Markt 1");
  assert.ok(known.calendar);
});

test("date warning depends on record type and preserves timed events", () => {
  for (const kind of ["activity", "place", "food_drink"]) {
    const item = normalizeCityContentItem({ title: "Locatie", kind, status: "Datum nog te controleren" });
    const detail = mapCityContentToExploreDetail(item, "locatie");
    assert.doesNotMatch(detail.status, /datum nog te controleren/i);
    assert.equal(detail.calendar, undefined);
    const card = buildExploreCards("events", [mapCityContentToBackendEvent(item, "alkmaar")], "Alkmaar", "", false)[0];
    assert.equal(card.time, "");
  }
  const event = normalizeCityContentItem({ title: "Evenement", kind: "event", status: "Datum nog te controleren", start_at: "ongeldig" });
  const detail = mapCityContentToExploreDetail(event, "evenement");
  assert.match(detail.status, /datum nog te controleren/i);
  assert.equal(detail.calendar, undefined);
  assert.equal(buildExploreCards("events", [mapCityContentToBackendEvent(event, "alkmaar")], "Alkmaar", "", false)[0].time, "Tijd volgt");
  const valid = mapCityContentToExploreDetail(normalizeCityContentItem({ kind: "event", start_at: "2027-01-02T10:00:00Z" }), "event");
  assert.ok(valid.calendar);
});

test("live price presentation distinguishes explicit evidence and preserves unknown", async () => {
  const { formatLivePrice } = await import("@/lib/livePrice");
  assert.equal(formatLivePrice({ isFree: true }), "Gratis");
  assert.equal(formatLivePrice({ priceMin: 0 }), "Gratis");
  assert.equal(formatLivePrice({ priceMin: 12.5 }), "Vanaf EUR 12,50");
  assert.equal(formatLivePrice({ priceMin: 12.5, priceMax: 12.5 }), "EUR 12,50");
  assert.equal(formatLivePrice({ priceMin: 12, priceMax: 15 }), "EUR 12,00 - EUR 15,00");
  assert.equal(formatLivePrice({ isFree: false, priceNote: "Betaald, prijs op aanvraag" }), "Betaald, prijs op aanvraag");
  assert.equal(formatLivePrice({ isFree: false }), "Prijs onbekend");
  assert.equal(formatLivePrice({ isFree: null }), "Prijs onbekend");
  const item = normalizeCityContentItem({ title: "Locatie", kind: "activity", is_free: false });
  assert.equal(mapCityContentToExploreDetail(item, "locatie").practical.pricing, "Prijs onbekend");
  assert.equal(mapCityContentToInspirationResult(item)?.price, "Prijs onbekend");
});
