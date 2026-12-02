import type { BackendEvent } from "@/components/city-explore/types";
import { getCityContentByCity, type CityContentItem } from "@/lib/api/cityContent";

export function mapCityContentToBackendEvent(
  item: CityContentItem,
  fallbackCity: string
): BackendEvent {
  const isFoodDrink = item.kind === "food_drink";

  return {
    id: item.id ?? 0,
    slug: item.slug,
    title: item.title ?? "Onbekende plek",
    city: item.city ?? fallbackCity,
    venue: item.venue,
    start_at: item.startAt,
    end_at: item.endAt,
    date_text: null,
    is_ongoing: false,
    is_free: item.isFree,
    price_min: item.priceMin,
    price_note: item.priceNote,
    source_url: item.sourceUrl,
    latitude: item.latitude,
    longitude: item.longitude,
    summary: item.summary,
    image: item.imageUrl,
    imageAlt: item.imageAlt,
    priority_score: item.priorityScore,
    rating_value: item.ratingValue,
    review_count: item.reviewCount,
    rating_source: item.ratingSource,
    rating_max: item.ratingMax,
    reviews_href: item.reviewsHref,
    featured: item.featured,
    editors_pick: item.editorsPick,
    hidden_gem: item.hiddenGem,
    category_label: item.category,
    kind: item.kind,
    tags: item.tags,
    status:
      item.statusOverride ||
      (isFoodDrink ? "Eten & drinken" : item.startAt ? null : "Plan dit moment"),
  };
}

export async function getCityContentEvents(city: string, signal?: AbortSignal): Promise<BackendEvent[]> {
  // Empty results are successful; errors stay distinct for the page to handle.
  const cityContent = await getCityContentByCity(city, { throwOnError: true, timeoutMs: 45_000, signal });

  return cityContent.map((item) => mapCityContentToBackendEvent(item, city));
}

