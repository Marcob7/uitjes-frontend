"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import DiscoverFlow from "./DiscoverFlow";
import CityExploreResultsSection from "./CityExploreResultsSection";
import type {
  CityExploreViewProps,
  PlannerSelections,
  ResultFilterKey,
} from "./types";
import {
  buildExploreCards,
  getEventsWithFallback,
  getSafeCityTheme,
} from "./utils";
import {
  buildDiscoverDetailHref,
  buildDiscoverUrl,
  getDiscoverPlannerStepCount,
  getDiscoverUrlState,
  type DiscoverView,
} from "./discoverUrl";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { selectDiscoverCards } from "@/lib/ontdek/wizardResults";
import { localePathname } from "@/lib/i18n/config";
import { getCityContentEvents } from "@/lib/ontdek/cityContent";
import { CityContentTimeoutError } from "@/lib/api/cityContent";
import type { BackendEvent } from "./types";

const PLANNER_STEP_COUNT = 3;

export default function CityExplorePage({
  city,
  events,
  useEventFallback = true,
}: CityExploreViewProps) {
  const { locale } = useLocale();
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [liveData, setLiveData] = useState<{ city: string; events: BackendEvent[]; error?: "timeout" | "error" } | null>(null);
  useEffect(() => {
    if (useEventFallback) return;
    const controller = new AbortController();
    setLiveData(null);
    getCityContentEvents(city, controller.signal).then(
      (loaded) => { if (!controller.signal.aborted) setLiveData({ city, events: loaded }); },
      (error) => { if (!controller.signal.aborted) setLiveData({ city, events: [], error: error instanceof CityContentTimeoutError ? "timeout" : "error" }); },
    );
    return () => controller.abort();
  }, [city, useEventFallback, loadAttempt]);
  const liveReady = useEventFallback || liveData?.city === city;
  const liveError = !useEventFallback && liveData?.city === city ? liveData.error : undefined;
  const dataNotice = !liveReady ? (
    <p role="status">{locale === "en" ? "Loading activities…" : "Uitjes worden geladen…"}</p>
  ) : liveError ? (
    <div role="alert"><p>{locale === "en" ? "Activities are temporarily unavailable." : liveError === "timeout" ? "Het ophalen duurt langer dan verwacht." : "De gegevens zijn tijdelijk niet beschikbaar."}</p><button type="button" className="underline" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>{locale === "en" ? "Try again" : "Opnieuw proberen"}</button></div>
  ) : null;
  const router = useRouter();
  const searchParams = useSearchParams();
  const discoverQuery = searchParams.toString();
  const urlState = useMemo(
    () => getDiscoverUrlState(new URLSearchParams(discoverQuery), city, !useEventFallback && (city === "alkmaar" || city === "amsterdam")),
    [city, discoverQuery, useEventFallback]
  );
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [completedStepCount, setCompletedStepCount] = useState(0);
  const [plannerSelections, setPlannerSelections] = useState<PlannerSelections>(
    () => urlState.plannerSelections
  );
  const [resultFilters, setResultFilters] = useState<ResultFilterKey[]>(
    () => urlState.resultFilters
  );
  const resultsRef = useRef<HTMLElement | null>(null);
  const pendingChoiceRef = useRef<{ query: string; step: number } | null>(null);
  // The URL is the only authority for results mode. A city or a partial
  // planner selection never closes the fullscreen wizard by itself.
  const isFlowOpen = !urlState.isResultsOpen;

  const cityTheme = useMemo(() => getSafeCityTheme(city), [city]);
  const cityLabel = cityTheme.label;

  const displayEvents = useMemo(() => {
    return useEventFallback ? getEventsWithFallback(city, events) : liveData?.city === city ? liveData.events : [];
  }, [city, events, useEventFallback, liveData]);

  const cards = useMemo(() => {
    return buildExploreCards(
      "events",
      displayEvents,
      cityLabel,
      cityTheme.fallbackImage,
      useEventFallback,
      city
    );
  }, [city, cityLabel, cityTheme.fallbackImage, displayEvents, useEventFallback]);

  const filteredCards = useMemo(
    () => selectDiscoverCards(cards, plannerSelections, completedStepCount, resultFilters, !useEventFallback),
    [cards, plannerSelections, completedStepCount, resultFilters, useEventFallback]
  );

  const previewCards = useMemo(() => {
    if (!plannerSelections.companion || !plannerSelections.moment || !plannerSelections.vibe) return [];
    return selectDiscoverCards(cards, plannerSelections, PLANNER_STEP_COUNT, resultFilters, !useEventFallback);
  }, [cards, plannerSelections, resultFilters, useEventFallback]);

  // The query string is the persistent source of truth. Keeping the local
  // state in lockstep also makes browser back/forward restore the exact result
  // set and its labels, instead of leaving stale answers behind.
  useLayoutEffect(() => {
    const completedSteps = getDiscoverPlannerStepCount(
      urlState.plannerSelections
    );

    setPlannerSelections(urlState.plannerSelections);
    setCompletedStepCount(completedSteps);
    setResultFilters(urlState.resultFilters);
    setSelectedId(urlState.selectedId);
    const pending = pendingChoiceRef.current;
    const pendingMatches = pending && pending.query === discoverQuery;
    setCurrentStep(pendingMatches ? pending.step : urlState.isResultsOpen ? 1 : Math.min(completedSteps + 1, PLANNER_STEP_COUNT + 1));
    if (pendingMatches) pendingChoiceRef.current = null;
  }, [urlState, discoverQuery]);

  function scrollToSection(target: HTMLElement | null, block: ScrollLogicalPosition) {
    if (!target) {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    target.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block,
    });
  }

  function showResults() {
    scrollToSection(resultsRef.current, "start");

    window.setTimeout(() => {
      resultsRef.current
        ?.querySelector<HTMLElement>("#explore-results-heading")
        ?.focus({ preventScroll: true });
    }, 0);
  }

  function openPlannerAtStep(step = 1) {
    setCurrentStep(step);
    const url = buildDiscoverUrl(city, plannerSelections);
    router.replace(`${url}&planner=1`, { scroll: false });
  }

  function editFlowChoices() {
    if (pendingChoiceRef.current) pendingChoiceRef.current.step = 1;
    setCurrentStep(1);
  }

  function handlePlannerSelectionChange(
    key: keyof PlannerSelections,
    value: NonNullable<PlannerSelections[keyof PlannerSelections]>
  ) {
    const nextSelections = { ...plannerSelections, [key]: value };
    setPlannerSelections(nextSelections);
    const url = buildDiscoverUrl(city, nextSelections);
    const query = url.split("?", 2)[1];
    pendingChoiceRef.current = query === discoverQuery ? null : { query, step: key === "companion" ? 2 : key === "moment" ? 3 : 4 };
    router.push(url, { scroll: false });
  }

  function handleFlowComplete() {
    setCompletedStepCount(PLANNER_STEP_COUNT);
    setCurrentStep(PLANNER_STEP_COUNT);
    router.replace(
      buildDiscoverUrl(city, plannerSelections, {
        resultFilters,
        isResultsOpen: true,
        view: "list",
        selectedId,
      }),
      { scroll: false }
    );
    window.setTimeout(showResults, 0);
  }

  function handleViewAllResults() {
    // This is deliberately different from completing the planner: it removes
    // every personal and result filter while retaining the selected city.
    setPlannerSelections({});
    setCompletedStepCount(0);
    setResultFilters([]);
    setCurrentStep(1);
    router.push(
      buildDiscoverUrl(city, {}, { isResultsOpen: true, view: "list" }),
      { scroll: false }
    );
    window.setTimeout(showResults, 0);
  }

  function handleToggleResultFilter(filter: ResultFilterKey) {
    const nextFilters = resultFilters.includes(filter)
      ? resultFilters.filter((item) => item !== filter)
      : [...resultFilters, filter];
    setResultFilters(nextFilters);
    router.replace(
      buildDiscoverUrl(city, plannerSelections, {
        resultFilters: nextFilters,
        isResultsOpen: true,
        view: urlState.view,
        selectedId,
      }),
      { scroll: false }
    );
  }

  function handleClearResultFilters() {
    setResultFilters([]);
    router.replace(
      buildDiscoverUrl(city, plannerSelections, {
        isResultsOpen: true,
        view: urlState.view,
        selectedId,
      }),
      { scroll: false }
    );
  }

  function handleClearAllFilters() {
    handleViewAllResults();
  }

  function handleSelectCard(id: number) {
    setSelectedId(id);
  }

  function handleMapSelectCard(id: number) {
    setSelectedId(id);
    router.replace(
      buildDiscoverUrl(city, plannerSelections, {
        resultFilters,
        isResultsOpen: true,
        view: urlState.view,
        selectedId: id,
      }),
      { scroll: false }
    );
  }

  function handleViewChange(view: DiscoverView) {
    router.replace(
      buildDiscoverUrl(city, plannerSelections, {
        resultFilters,
        isResultsOpen: true,
        view,
        selectedId,
      }),
      { scroll: false }
    );
  }

  useEffect(() => {
    const firstAvailableId = filteredCards[0]?.id ?? null;
    setSelectedId((current) =>
      current && filteredCards.some((card) => card.id === current)
        ? current
        : firstAvailableId
    );
  }, [filteredCards]);

  return (
    <main
      className="min-h-screen bg-[#F6F5F0] pt-32 text-[#171717] lg:pt-48"
      style={{ backgroundColor: "#f8f5f3" }}
    >
      {!isFlowOpen && useEventFallback ? <p role="status" className="mx-auto max-w-[1214px] px-4 text-sm">Demogegevens</p> : null}
      {!isFlowOpen && dataNotice ? <div className="mx-auto max-w-[1214px] px-4 py-8">{dataNotice}</div> : null}
      {!isFlowOpen && !dataNotice ? (
        <CityExploreResultsSection
          cityLabel={cityLabel}
          filteredCards={filteredCards}
          selectedId={selectedId}
          onSelectCard={handleSelectCard}
          onMapSelectCard={handleMapSelectCard}
          sectionRef={resultsRef}
          plannerSelections={plannerSelections}
          completedStepCount={completedStepCount}
          onEditSelection={openPlannerAtStep}
          resultFilters={resultFilters}
          onToggleResultFilter={handleToggleResultFilter}
          onClearResultFilters={handleClearResultFilters}
          onClearAllFilters={handleClearAllFilters}
          view={urlState.view}
          onViewChange={handleViewChange}
          getDetailHref={(href) =>
            localePathname(buildDiscoverDetailHref(href, {
              city,
              plannerSelections,
              resultFilters,
              isResultsOpen: true,
              view: urlState.view,
              selectedId,
            }), locale)
          }
        />
      ) : null}
      {isFlowOpen ? (
        <DiscoverFlow
          cityLabel={cityLabel}
          selections={plannerSelections}
          currentStep={currentStep}
          onStepChange={setCurrentStep}
          onEditChoices={editFlowChoices}
          onSelectionChange={handlePlannerSelectionChange}
          previewCards={previewCards}
          onComplete={handleFlowComplete}
          onViewAllResults={handleViewAllResults}
          isDemo={useEventFallback}
          dataNotice={dataNotice}
        />
      ) : null}
    </main>
  );
}
