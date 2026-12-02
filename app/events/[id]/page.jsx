export const runtime = "edge";

import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/Breadcrumbs";
import CityContentError from "@/components/city-explore/CityContentError";
import { CityContentTimeoutError, getCityContentById } from "@/lib/api/cityContent";
import { mapCityContentToExploreDetail } from "@/lib/exploreDetailData";
import { safeReviewUrl } from "@/lib/reviewData";

export default async function EventDetailPage({ params }) {
  let event;
  try {
    event = await getCityContentById(params.id);
  } catch (error) {
    return <CityContentError timeout={error instanceof CityContentTimeoutError} />;
  }
  if (!event) notFound();
  const detail = mapCityContentToExploreDetail(event, event.slug || params.id);
  const sourceUrl = safeReviewUrl(event.sourceUrl);

  return (
    <main className="min-h-screen bg-[#f7f5f0] px-4 py-6 text-[#171717] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Events", href: "/events" }, { label: detail.title }]} className="mb-6" />
        <div className="rounded-[2rem] border border-[#e7e0d5] bg-white px-5 py-6 shadow-[0_18px_40px_rgba(57,43,27,0.05)] sm:px-8 sm:py-8">
          <h1 className="text-[clamp(2rem,5vw,3.2rem)] font-semibold leading-[0.96] tracking-[-0.05em]">{detail.title}</h1>
          <p className="mt-3 text-sm leading-7 text-[#62594e]">{detail.city} · {detail.category}</p>
          {detail.practical.address ? <p className="mt-3">{detail.practical.address}</p> : null}
          {(event.description || event.summary) ? <p className="mt-4">{event.description || event.summary}</p> : null}
          {detail.practical.openingHours ? <p className="mt-4"><b>Datum en tijd:</b> {detail.practical.openingHours}</p> : null}
          {detail.practical.pricing ? <p className="mt-3"><b>Prijs:</b> {detail.practical.pricing}</p> : null}
          {sourceUrl ? <p className="mt-5"><a className="underline underline-offset-4" href={sourceUrl} target="_blank" rel="noreferrer">Bekijk website</a></p> : null}
          <p className="mt-3"><Link className="underline underline-offset-4" href="/events">Terug naar events</Link></p>
        </div>
      </div>
    </main>
  );
}
