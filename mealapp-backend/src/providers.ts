import { db } from './db';
import { cacheGetJSON, cacheSetJSON } from './cache';

export interface Provider {
  id: number;
  slug: string;
  display_name: string;
  category: 'food_delivery' | 'grocery';
  integration_type: 'deep_link' | 'affiliate_link' | 'official_api';
  url_template: string;
  logo_url: string | null;
  affiliate_tag: string | null;
  priority: number;
}

export const getProvidersForCountry = async (
  countryCode: string,
): Promise<Provider[]> => {
  const cacheKey = `providers:${countryCode}`;
  const cached = await cacheGetJSON<Provider[]>(cacheKey);
  if (cached) return cached;

  const result = await db.query(
    `
    SELECT p.id, p.slug, p.display_name, p.category, p.integration_type,
           p.url_template, p.logo_url, cp.affiliate_tag, cp.priority
    FROM providers p
    JOIN country_providers cp ON cp.provider_id = p.id
    WHERE cp.country_code = $1
      AND cp.enabled = TRUE
      AND p.is_active = TRUE
    ORDER BY cp.priority ASC
    `,
    [countryCode],
  );

  const providers = result.rows as Provider[];
  await cacheSetJSON(cacheKey, providers, 300);
  return providers;
};
