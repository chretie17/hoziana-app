import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { readText, writeText } from "@/lib/storage";

const favoritesFile = "favorite-songs.json";

type FavoritesState = {
  /** Song slugs, the most recently added first. */
  favorites: string[];
  isFavorite: (slug: string) => boolean;
  /** Adds the song, or takes it off again; returns whether it is now a favourite. */
  toggleFavorite: (slug: string) => boolean;
};

const FavoritesContext = createContext<FavoritesState | null>(null);

/**
 * The songs someone has kept, on this phone only — no account, works with no
 * signal, and nobody else sees the list. A song the choir later takes out of
 * the songbook simply stops showing; it comes back if the song does.
 */
export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    void readText(favoritesFile).then((saved) => {
      if (!saved) return;
      try {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) setFavorites([...new Set(parsed.filter((slug): slug is string => typeof slug === "string"))]);
      } catch {
        // A damaged list starts again rather than stopping the app.
      }
    });
  }, []);

  const isFavorite = useCallback((slug: string) => favorites.includes(slug), [favorites]);

  const toggleFavorite = useCallback(
    (slug: string) => {
      const adding = !favorites.includes(slug);
      const next = adding ? [slug, ...favorites] : favorites.filter((entry) => entry !== slug);
      setFavorites(next);
      void writeText(favoritesFile, JSON.stringify(next));
      return adding;
    },
    [favorites],
  );

  const value = useMemo(() => ({ favorites, isFavorite, toggleFavorite }), [favorites, isFavorite, toggleFavorite]);
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesState {
  const value = useContext(FavoritesContext);
  if (!value) throw new Error("useFavorites must be used inside FavoritesProvider");
  return value;
}
