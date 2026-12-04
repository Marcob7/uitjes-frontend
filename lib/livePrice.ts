export type LivePrice = { isFree?: boolean | null; priceMin?: number | null; priceMax?: number | null; priceNote?: string | null };

// The backend defaults is_free to false, so false alone does not establish a paid price.
export function formatLivePrice({ isFree, priceMin, priceMax, priceNote }: LivePrice): string {
  if (priceNote?.trim()) return priceNote.trim();
  if (isFree === true || priceMin === 0) return "Gratis";
  const amount = (value: number) => `EUR ${value.toFixed(2).replace(".", ",")}`;
  if (typeof priceMin === "number" && typeof priceMax === "number") {
    return priceMin === priceMax ? amount(priceMin) : `${amount(priceMin)} - ${amount(priceMax)}`;
  }
  if (typeof priceMin === "number") return `Vanaf ${amount(priceMin)}`;
  return "Prijs onbekend";
}
