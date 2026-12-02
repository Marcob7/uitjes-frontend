export type CategoryKey =
  | "events"
  | "attractions"
  | "restaurants"
  | "bars"
  | "thingsToDo";

export type BackendEvent = {
  id: number;
  slug?: string | null;
  /**
   * Feature-owned destination for this result. Shared consumers (such as the
   * map) must use this directly instead of deriving a route from event data.
   */
  href?: string | null;
  title: string;
  city: string;
  venue: string | null;
  start_at: string | null;
  end_at: string | null;
  date_text: string | null;
  is_ongoing: boolean;
  is_free: boolean | null;
  price_min: number | null;
  price_note?: string | null;
  source_url: string | null;
  latitude?: number | null;
  longitude?: number | null;
  summary?: string | null;
  walk_minutes?: number | null;
  rating?: number | null;
  rating_value?: number | string | null;
  review_count?: number | string | null;
  rating_source?: string | null;
  rating_max?: number | string | null;
  rating_url?: string | null;
  reviews_href?: string | null;
  image?: string | null;
  imageAlt?: string | null;
  priority_score?: number | null;
  featured?: boolean;
  is_featured?: boolean;
  editors_pick?: boolean;
  hidden_gem?: boolean;
  is_hidden_gem?: boolean;
  status?: string | null;
  category_label?: string | null;
  kind?: string | null;
  tags?: string[];
  audiences?: PlannerCompanion[];
  moments?: PlannerMoment[];
  vibes?: PlannerVibe[];
};

export type CityExploreViewProps = {
  city: string;
  events: BackendEvent[];
  useEventFallback?: boolean;
};

export type ExploreCard = {
  id: number;
  eventId?: number | null;
  isLive?: boolean;
  title: string;
  label: string;
  time: string;
  location: string;
  image: string | null;
  imageAlt?: string | null;
  href: string;
  description?: string;
  price?: string;
  isFree?: boolean | null;
  priceMin?: number | null;
  distance?: string;
  status?: string;
  ratingValue?: number | null;
  reviewCount?: number | null;
  ratingSource?: string | null;
  ratingMax?: number | null;
  /** Feature-owned review destination, supplied by the data mapper. */
  reviewsHref?: string | null;
  priorityScore?: number | null;
  featured?: boolean;
  editorsPick?: boolean;
  hiddenGem?: boolean;
  startAt?: string | null;
  endAt?: string | null;
  isOngoing?: boolean;
  kind?: string | null;
  tags?: string[];
  audiences?: PlannerCompanion[];
  moments?: PlannerMoment[];
  vibes?: PlannerVibe[];
  latitude?: number | null;
  longitude?: number | null;
};

export type PlannerCompanion = "solo" | "date" | "gezin" | "vrienden";

export type PlannerMoment = "nu" | "vanavond" | "morgen" | "weekend";

export type PlannerVibe = "cultureel" | "actief" | "eten-drinken" | "relaxed";

export type PlannerSelections = {
  /** Answers are collected progressively, so an unfinished planner is valid. */
  companion?: PlannerCompanion;
  moment?: PlannerMoment;
  vibe?: PlannerVibe;
};

export type ResultFilterKey =
  | "food_drink"
  | "outings"
  | "free"
  | "now"
  | "evening"
  | "culture"
  | "active";

export type CalendarView = "dag" | "week" | "maand" | "jaar";

export type CalendarCategory =
  | "Alle categorieen"
  | "Kunst"
  | "Muziek"
  | "Theater"
  | "Culinair";

export type CalendarEvent = {
  id: number;
  title: string;
  category: Exclude<CalendarCategory, "Alle categorieen">;
  city: string;
  date: string;
  time?: string;
  color: "green" | "purple" | "sand";
};

export type SafeCityTheme = {
  slug: string;
  label: string;
  description?: string;
  heroImage: string;
  fallbackImage: string;
  liquid: {
    deep: string;
    mid: string;
    highlight: string;
  };
  colors: {
    pageBackground: string;
    softSurface?: string;
    accent: string;
    accentText: string;
    heading?: string;
    text?: string;
    mutedSurface?: string;
  };
};

export type IconicCard = {
  id: number;
  title: string;
  description: string;
  cta: string;
  image: string;
};

export type HeroRecommendation = {
  id: number;
  tag: string;
  title: string;
  subtitle: string;
  href: string;
};

export type ExploreFeatureCard = {
  id: number;
  title: string;
  description: string;
  icon: "spark" | "clock" | "map";
  tone: "butter" | "mint" | "mist";
};

export type EditorialContent = {
  editionTag: string;
  titleIntro: string;
  titleAccent: string;
  titleOutro: string;
  intro: string;
  ctaLabel: string;
  recommendations: HeroRecommendation[];
  momentFilters: string[];
  featureCards: ExploreFeatureCard[];
};
