import assert from "node:assert/strict";
import test from "node:test";
import { buildExploreCards } from "@/components/city-explore/utils";
import type { BackendEvent } from "@/components/city-explore/types";
import { normalizeCityContentItem } from "@/lib/api/cityContent";
import { mapCityContentToInspirationResult } from "@/lib/inspiration/cityContentMapper";
import { mapCityContentToExploreDetail } from "@/lib/exploreDetailData";
import { safeReviewUrl } from "./reviewData";

test("event cards preserve unknown and explicit scales and safe review links", () => {
  const base: BackendEvent = { id: 1, title: "Concert", city: "test", venue: null, start_at: null, end_at: null, date_text: null, is_ongoing: false, is_free: false, price_min: null, source_url: null, rating_value: 8.6, review_count: 7, rating_url: "javascript:bad", reviews_href: "https://example.com/reviews" };
  const card = buildExploreCards("events", [base], "Test", "", false)[0];
  assert.equal(card.ratingValue, 8.6);
  assert.equal(card.ratingMax, null);
  assert.equal(card.reviewsHref, "https://example.com/reviews");
  const ten = buildExploreCards("events", [{ ...base, rating_max: 10, rating_url: "https://example.com/primary" }], "Test", "", false)[0];
  assert.equal(ten.ratingMax, 10);
  assert.equal(ten.reviewsHref, "https://example.com/primary");
  assert.equal(safeReviewUrl("data:text/html,hi"), null);
});


test("API data reaches inspiration cards and detail without invented scale", () => {
  const item = normalizeCityContentItem({ id: 2, slug: "test", title: "Test", city: "amsterdam", address: "Markt 1", description: "Een echte beschrijving", rating_value: "4.6", review_count: 21, rating_url: "https://example.com/reviews" });
  const inspiration = mapCityContentToInspirationResult(item);
  assert.ok(inspiration);
  assert.equal(inspiration.location, "Markt 1");
  assert.equal(inspiration.detail, "Een echte beschrijving");
  assert.equal(inspiration.ratingMax, null);
  assert.equal(inspiration.reviewsHref, "https://example.com/reviews");
  const detail = mapCityContentToExploreDetail(item, "test");
  assert.equal(detail.practical.address, "Markt 1");
  assert.equal(detail.aboutText, "Een echte beschrijving");
  assert.equal(detail.ratingMax, null);
});
