import { db } from './db';
import { cacheGetJSON, cacheSetJSON } from './cache';

export interface NormalizedIngredient {
  raw: string;
  canonical: string;
  search_query: string;
}

export const normalizeIngredient = async (
  raw: string,
  countryCode: string,
): Promise<NormalizedIngredient> => {
  const lower = raw.trim().toLowerCase();
  const cacheKey = `ing:${countryCode}:${lower}`;
  const cached = await cacheGetJSON<NormalizedIngredient>(cacheKey);
  if (cached) return cached;

  const result = await db.query(
    `
    SELECT i.canonical_name,
           COALESCE(icq.search_query, i.canonical_name) AS search_query
    FROM ingredients i
    LEFT JOIN ingredient_aliases ia ON ia.ingredient_id = i.id
    LEFT JOIN ingredient_country_queries icq
      ON icq.ingredient_id = i.id AND icq.country_code = $2
    WHERE i.canonical_name = $1 OR ia.alias = $1
    LIMIT 1
    `,
    [lower, countryCode],
  );

  const normalized: NormalizedIngredient = result.rows[0]
    ? {
        raw,
        canonical: result.rows[0].canonical_name,
        search_query: result.rows[0].search_query,
      }
    : { raw, canonical: lower, search_query: lower };

  await cacheSetJSON(cacheKey, normalized, 86400);
  return normalized;
};

export const normalizeIngredients = async (
  raws: string[],
  countryCode: string,
): Promise<NormalizedIngredient[]> => {
  return Promise.all(raws.map(r => normalizeIngredient(r, countryCode)));
};
