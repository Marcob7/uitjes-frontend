"use client";

import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "@/components/AuthProvider";
import {
  addFavorite,
  getFavorites,
  removeFavorite,
  type FavoriteItem,
} from "@/lib/favorites";

type FavoriteActionResult = {
  ok: boolean;
  reason?: "loading" | "not_logged_in" | "failed";
  status?: number;
  data?: unknown;
};

type FavoritesContextValue = {
  loading: boolean;
  error: boolean;
  favorites: FavoriteItem[];
  isFavorite: (eventId: number) => boolean;
  add: (eventId: number) => Promise<FavoriteActionResult>;
  remove: (eventId: number) => Promise<FavoriteActionResult>;
  refresh: () => Promise<void>;
};

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const { status, user, logout } = auth;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const refreshInFlight = useRef(false);
  const refreshVersion = useRef(0);

  const refresh = useCallback(async () => {
    if (status === "checking") {
      setLoading(true);
      return;
    }

    if (!user) {
      refreshVersion.current += 1;
      setFavorites([]);
      setError(false);
      setLoading(false);
      return;
    }

    if (refreshInFlight.current) return;

    refreshInFlight.current = true;
    const requestVersion = ++refreshVersion.current;
    setLoading(true);
    setError(false);

    try {
      const result = await getFavorites();

      if (requestVersion !== refreshVersion.current) return;

      if (result.status === "unauthorized") {
        logout();
        return;
      }

      setFavorites(result.favorites);
    } catch {
      if (requestVersion === refreshVersion.current) {
        // Preserve any already rendered favorites; only an actual successful
        // response is allowed to replace the list with an empty one.
        setError(true);
      }
    } finally {
      refreshInFlight.current = false;
      if (requestVersion === refreshVersion.current) {
        setLoading(false);
      }
    }
  }, [status, user, logout]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const favoriteIds = useMemo(
    () => new Set(favorites.map((favorite) => favorite.event_id)),
    [favorites]
  );

  const value = useMemo<FavoritesContextValue>(() => {
    return {
      loading,
      error,
      favorites,
      isFavorite: (eventId: number) => favoriteIds.has(eventId),
      add: async (eventId: number) => {
        if (loading) return { ok: false, reason: "loading" };
        if (!auth.user) return { ok: false, reason: "not_logged_in" };

        const response = await addFavorite(eventId);

        if (!response.ok) {
          return {
            ok: false,
            reason: response.auth === false ? "not_logged_in" : "failed",
            status: response.status,
            data: response.data,
          };
        }

        await refresh();
        return { ok: true };
      },
      remove: async (eventId: number) => {
        if (loading) return { ok: false, reason: "loading" };
        if (!auth.user) return { ok: false, reason: "not_logged_in" };

        const response = await removeFavorite(eventId);

        if (!response.ok) {
          return {
            ok: false,
            reason: response.auth === false ? "not_logged_in" : "failed",
            status: response.status,
            data: response.data,
          };
        }

        setFavorites((current) =>
          current.filter((favorite) => favorite.event_id !== eventId)
        );
        return { ok: true };
      },
      refresh,
    };
  }, [auth.user, error, favoriteIds, favorites, loading, refresh]);

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error("useFavorites must be used inside <FavoritesProvider>");
  }
  return context;
}
