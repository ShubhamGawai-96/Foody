import axios, { AxiosRequestConfig } from 'axios';

const API_BASE = process.env.EXPO_PUBLIC_API_BASE ?? 'http://localhost:3000';

const client = axios.create({ baseURL: `${API_BASE}/api/v1`, timeout: 10000 });

const authHeader = (token: string | null) =>
  token ? { Authorization: `Bearer ${token}` } : {};

// ===== Auth =====
export const syncMe = (
  token: string,
  body: { display_name: string; avatar_url?: string | null; bio?: string | null },
) => client.post('/auth/sync', body, { headers: authHeader(token) }).then(r => r.data.user);

export const getMe = (token: string) =>
  client.get('/me', { headers: authHeader(token) }).then(r => r.data.user);

export const updateMe = (token: string, body: Record<string, unknown>) =>
  client.patch('/me', body, { headers: authHeader(token) }).then(r => r.data.user);

// ===== Recipes =====
export interface RecipeIngredient {
  name: string;
  amount?: string;
  unit?: string;
}

export interface CreateRecipePayload {
  title: string;
  description?: string;
  ingredients: RecipeIngredient[];
  steps: string[];
  youtube_url?: string;
  cover_image_url?: string;
  cuisine?: string;
  category?: string;
  prep_minutes?: number;
  cook_minutes?: number;
  servings?: number;
  is_premium?: boolean;
}

export const createRecipe = (token: string, body: CreateRecipePayload) =>
  client.post('/recipes', body, { headers: authHeader(token) }).then(r => r.data.recipe);

export const getRecipe = (id: string, token: string | null) =>
  client.get(`/recipes/${id}`, { headers: authHeader(token) }).then(r => r.data.recipe);

export const reportRecipe = (
  id: string,
  token: string,
  reason: string,
  details?: string,
) =>
  client
    .post(`/recipes/${id}/report`, { reason, details }, { headers: authHeader(token) })
    .then(r => r.data);

// ===== Users / social =====
export const getUserProfile = (uid: string, token: string | null) =>
  client.get(`/users/${uid}`, { headers: authHeader(token) }).then(r => r.data);

export const getUserRecipes = (uid: string, token: string | null) =>
  client.get(`/users/${uid}/recipes`, { headers: authHeader(token) }).then(r => r.data.recipes);

export const followUser = (uid: string, token: string) =>
  client.post(`/users/${uid}/follow`, null, { headers: authHeader(token) }).then(r => r.data);

export const unfollowUser = (uid: string, token: string) =>
  client.delete(`/users/${uid}/follow`, { headers: authHeader(token) }).then(r => r.data);

// ===== Feed =====
export const getFeed = (
  token: string,
  type: 'following' | 'subscribing' = 'following',
  before?: string,
) => {
  const params: AxiosRequestConfig['params'] = { type };
  if (before) params.before = before;
  return client.get('/feed', { params, headers: authHeader(token) }).then(r => r.data);
};

// ===== Recipe links (food delivery / grocery) =====
export const fetchRecipeLinks = (
  recipe: { name: string; ingredients: string[] },
  location?: { lat: number; lng: number },
) =>
  client
    .post('/recipes/links', { recipe, location })
    .then(r => r.data);
