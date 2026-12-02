import { getCityContentBySlug } from "@/lib/api/cityContent";
import { getExploreDetailBySlug, mapCityContentToExploreDetail } from "@/lib/exploreDetailData";
import { normalizeCitySlug } from "@/lib/cityConfig";
import { isCityContentCity } from "@/lib/cityContentCities";

/** A public API result always takes precedence; demo fallback requires demo city context. */
export async function getExploreDetail(slug: string, city?: string, source?: string) {
  const item = await getCityContentBySlug(slug);
  if (item) return mapCityContentToExploreDetail(item, slug);
  if (source === "api" || !city || isCityContentCity(city)) return null;
  const demo = getExploreDetailBySlug(slug);
  return demo && (demo.citySlug || normalizeCitySlug(demo.city)) === city ? demo : null;
}
