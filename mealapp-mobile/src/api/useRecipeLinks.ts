import { useEffect, useState } from 'react';
import * as Location from 'expo-location';
import { fetchRecipeLinks } from './api';

export interface ProviderLink {
  provider: string;
  display_name: string;
  category: 'food_delivery' | 'grocery';
  link: string;
  logo_url?: string | null;
  items?: Array<{ ingredient: string; link: string }>;
}

export interface RecipeLinksResponse {
  location: { country: string; country_code: string; city: string; source: string };
  food_delivery: ProviderLink[];
  grocery: ProviderLink[];
  ingredients: Array<{ raw: string; canonical: string; search_query: string }>;
  fallback: boolean;
}

const getCoords = async (): Promise<{ lat: number; lng: number } | null> => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return null;
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return { lat: pos.coords.latitude, lng: pos.coords.longitude };
  } catch {
    return null;
  }
};

export const useRecipeLinks = (recipe: { name: string; ingredients: string[] } | null) => {
  const [data, setData] = useState<RecipeLinksResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!recipe) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const coords = await getCoords();
        const response = await fetchRecipeLinks(recipe, coords ?? undefined);
        if (!cancelled) setData(response as RecipeLinksResponse);
      } catch (err: any) {
        if (!cancelled) setError(err?.message ?? 'Failed to load links');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [recipe?.name, JSON.stringify(recipe?.ingredients)]);

  return { data, loading, error };
};
