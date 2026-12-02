export const runtime = "edge";

import type { Metadata } from "next";
import { redirect } from "next/navigation";

import CityExplorePage from "@/components/city-explore/page";
import DiscoverCityChoiceFlow from "@/components/city-explore/DiscoverCityChoiceFlow";
import { getEventsWithFallback } from "@/components/city-explore/utils";
import { getCityContentEvents } from "@/lib/ontdek/cityContent";
import { CityContentTimeoutError } from "@/lib/api/cityContent";
import CityContentError from "@/components/city-explore/CityContentError";
import { isCityContentCity } from "@/lib/cityContentCities";
import { findCity, getCityLabel, normalizeCitySlug } from "@/lib/cityConfig";
import { getRequestLocale, getRequestPathname } from "@/lib/i18n/request";
import { getLocaleAlternates, getLocaleOpenGraph } from "@/lib/i18n/seo";
import { buildSearchHref } from "@/lib/search/searchHref";

type OntdekPageProps = {
  searchParams?: {
    city?: string;
    query?: string;
  };
};

function getDisplayCity(city: string) {
  return getCityLabel(city) ?? "Nederland";
}

export function generateMetadata({ searchParams }: OntdekPageProps): Metadata {
  const locale = getRequestLocale();
  const pathname = getRequestPathname();
  const cityFromQuery = getCitySlugFromQuery(searchParams?.query);
  const city = searchParams?.city
    ? normalizeCity(searchParams.city)
    : cityFromQuery
      ? normalizeCity(cityFromQuery)
      : null;

  if (city) {
    const cityLabel = getDisplayCity(city);
    const localizedPathname = `${pathname}?city=${encodeURIComponent(city)}`;

    return {
      title: `Uitjes in ${cityLabel} | Activiteiten en evenementen`,
      description: `Ontdek activiteiten, evenementen en plekken om uit te gaan in ${cityLabel}. Bekijk wat er vandaag en binnenkort te doen is.`,
      alternates: getLocaleAlternates(localizedPathname, locale),
      openGraph: {
        title: `Uitjes in ${cityLabel} | Activiteiten en evenementen`,
        description: `Ontdek activiteiten, evenementen en plekken om uit te gaan in ${cityLabel}.`,
        ...getLocaleOpenGraph(locale, localizedPathname),
      },
    };
  }

  return {
    title: "Uitjes en activiteiten per stad | Uitjes",
    description: "Ontdek leuke activiteiten, evenementen en adressen in Nederlandse steden. Kies een stad en bekijk wat er te doen is.",
    alternates: getLocaleAlternates(pathname, locale),
    openGraph: {
      title: "Uitjes en activiteiten per stad | Uitjes",
      description: "Ontdek leuke activiteiten, evenementen en adressen in Nederlandse steden.",
      ...getLocaleOpenGraph(locale, pathname),
    },
  };
}

function normalizeCity(value: string | undefined) {
  if (!value) return null;

  return normalizeCitySlug(value);
}

function getCitySlugFromQuery(query: string | undefined) {
  const normalizedQuery = normalizeCitySlug(query);
  if (!normalizedQuery) return null;

  return findCity(normalizedQuery)?.value ?? null;
}


async function BackendCityExplorePage({
  city,
}: {
  city: string;
}) {
  let events;
  try {
    events = await getCityContentEvents(city);
  } catch (error) {
    return <CityContentError timeout={error instanceof CityContentTimeoutError} />;
  }

  return (
    <CityExplorePage
      city={city}
      events={events}
      useEventFallback={false}
    />
  );
}

export default function OntdekPage({ searchParams }: OntdekPageProps) {
  const query = searchParams?.query?.trim();
  const cityFromQuery = getCitySlugFromQuery(query);

  if (query && !searchParams?.city && !cityFromQuery) {
    redirect(buildSearchHref(getRequestLocale(), { query }));
  }

  const city = normalizeCity(searchParams?.city ?? cityFromQuery ?? undefined);

  // A city is only selected when it was supplied by the URL (or resolved from
  // the legacy `query` city link). Do not turn a bare /ontdek visit into a
  // city context: the choice flow is the intended starting point.
  if (!city) {
    return <DiscoverCityChoiceFlow />;
  }

  if (isCityContentCity(city)) {
    return <BackendCityExplorePage city={city} />;
  }

  const dummyEvents = getEventsWithFallback(city, []);

  return (
    <CityExplorePage
      city={city}
      events={dummyEvents}
      useEventFallback
    />
  );
}
