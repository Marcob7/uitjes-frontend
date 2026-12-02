"use client";

import ExploreCardItem from "@/components/city-explore/ExploreCardItem";
import { FullscreenChoiceResults } from "@/components/city-explore/FullscreenChoiceFlow";
import type { ExploreCard } from "@/components/city-explore/types";
import { useLocale } from "@/components/i18n/LocaleProvider";

type InspirationResultsPreviewProps = {
  cityLabel: string;
  previewCards: ExploreCard[];
  totalPreviewCount: number;
  isLoading: boolean;
  error: "timeout" | "network" | null;
  isDemo: boolean;
  onRetry: () => void;
  onEditChoices: () => void;
};

/** Renders the existing six-item maximum preview without owning result matching. */
export default function InspirationResultsPreview({
  cityLabel,
  previewCards,
  totalPreviewCount,
  isLoading,
  error,
  isDemo,
  onRetry,
  onEditChoices,
}: InspirationResultsPreviewProps) {
  const { t } = useLocale();
  const description = error ? "Gegevens tijdelijk niet beschikbaar" : isLoading
    ? t("inspiration.loadingResults")
    : totalPreviewCount === 1
      ? t("inspiration.ideaInCity", { city: cityLabel })
      : t("inspiration.ideasInCity", { count: totalPreviewCount, city: cityLabel });

  return (
    <FullscreenChoiceResults description={description}>
      {isDemo ? <p role="status" className="mt-3 text-sm">Demogegevens</p> : !error && !isLoading && previewCards.length ? <p className="mt-3 text-sm">Niet alle voorkeuren zijn te controleren met de beschikbare gegevens.</p> : null}
      {error ? <div role="alert" className="mt-8"><p>{error === "timeout" ? "De gegevensbron reageert te langzaam." : "De gegevensbron is tijdelijk niet bereikbaar."}</p><button type="button" className="mt-4 underline" onClick={onRetry}>Opnieuw proberen</button></div> : isLoading ? (
        <p className="mt-8 max-w-2xl border-y border-[#DCE1DC] py-8 text-sm leading-6 text-[#65736C] sm:text-base" role="status">
          {t("inspiration.loadingStatus")}
        </p>
      ) : previewCards.length ? (
        <div className="mt-8 grid gap-3 sm:grid-cols-2 sm:gap-4">
          {previewCards.map((card) => (
            <ExploreCardItem key={card.href} card={card} />
          ))}
        </div>
      ) : (
        <div className="mt-8 max-w-2xl border-y border-[#DCE1DC] py-8 sm:py-10">
          <p className="text-lg font-semibold tracking-[-0.025em]">
            {t("inspiration.noMatch", { city: cityLabel })}
          </p>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#65736C] sm:text-base">
            {t("inspiration.noMatchIntro")}
          </p>
          <button type="button" onClick={onEditChoices} className="mt-5 inline-flex min-h-11 items-center rounded-full border border-[#DCE1DC] bg-white px-4 py-2 text-sm font-semibold text-[#355E7A] transition hover:border-[#355E7A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005FCC]">
            {t("inspiration.editChoices")}
          </button>
        </div>
      )}
    </FullscreenChoiceResults>
  );
}
