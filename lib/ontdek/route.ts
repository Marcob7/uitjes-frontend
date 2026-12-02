import { buildMapsSearchHref } from "@/lib/actionLinks";

/** A live route needs an address or actual coordinates, never just a city. */
export function getDetailRouteHref(input: { isApi?: boolean; venue?: string; address?: string; city?: string; latitude?: number | null; longitude?: number | null }) {
  const { address, venue, city, latitude, longitude } = input;
  if (!input.isApi) {
    const query = [venue, address, city].filter(Boolean).join(", ");
    return query ? buildMapsSearchHref(query) : null;
  }
  if (address?.trim()) return buildMapsSearchHref([address.trim(), city].filter(Boolean).join(", "));
  if (typeof latitude === "number" && Number.isFinite(latitude) && latitude >= -90 && latitude <= 90 &&
      typeof longitude === "number" && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180) {
    return buildMapsSearchHref(`${latitude}, ${longitude}`);
  }
  return null;
}
