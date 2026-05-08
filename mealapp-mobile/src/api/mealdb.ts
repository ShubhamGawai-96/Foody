import axios from 'axios';
import { Category, Meal, MealSummary } from '../types';

const BASE_URL = 'https://themealdb.com/api/json/v1/1';

const client = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
});

export const fetchCategories = async (signal?: AbortSignal): Promise<Category[]> => {
  const response = await client.get('/categories.php', { signal });
  return response.data?.categories ?? [];
};

export const fetchRecipesByCategory = async (
  category: string,
  signal?: AbortSignal,
): Promise<MealSummary[]> => {
  const response = await client.get(`/filter.php?c=${encodeURIComponent(category)}`, { signal });
  return response.data?.meals ?? [];
};

export const searchRecipesByName = async (
  query: string,
  signal?: AbortSignal,
): Promise<MealSummary[]> => {
  const response = await client.get(`/search.php?s=${encodeURIComponent(query)}`, { signal });
  return response.data?.meals ?? [];
};

export const fetchMealById = async (
  id: string,
  signal?: AbortSignal,
): Promise<Meal | null> => {
  const response = await client.get(`/lookup.php?i=${encodeURIComponent(id)}`, { signal });
  return response.data?.meals?.[0] ?? null;
};
