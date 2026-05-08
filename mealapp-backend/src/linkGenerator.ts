import { Provider } from './providers';
import { NormalizedIngredient } from './ingredients';
import { ResolvedLocation } from './location';

export interface GeneratedLink {
  provider: string;
  display_name: string;
  category: 'food_delivery' | 'grocery';
  link: string;
  logo_url?: string | null;
  items?: Array<{ ingredient: string; link: string }>;
}

const fillTemplate = (
  template: string,
  vars: Record<string, string | undefined>,
): string => {
  let url = template;
  for (const [key, value] of Object.entries(vars)) {
    const placeholder = `{${key}}`;
    if (url.includes(placeholder)) {
      url = url.replaceAll(placeholder, encodeURIComponent(value ?? ''));
    }
  }
  url = url.replace(/\{[a-z_]+\}/g, '');
  url = url.replace(/[?&]([a-z_]+=&)+/gi, '?').replace(/&{2,}/g, '&').replace(/[?&]$/, '');
  return url;
};

const slugify = (s: string): string =>
  s.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

export const buildFoodDeliveryLink = (
  provider: Provider,
  recipeName: string,
  location: ResolvedLocation,
): GeneratedLink => {
  const link = fillTemplate(provider.url_template, {
    query: recipeName,
    city: slugify(location.city || 'ncr'),
    lat: '',
    lng: '',
    affiliate_tag: provider.affiliate_tag ?? '',
  });
  return {
    provider: provider.slug,
    display_name: provider.display_name,
    category: 'food_delivery',
    link,
    logo_url: provider.logo_url,
  };
};

export const buildGroceryLink = (
  provider: Provider,
  ingredients: NormalizedIngredient[],
): GeneratedLink => {
  const combinedQuery = ingredients.map(i => i.search_query).join(' ');

  const mainLink = fillTemplate(provider.url_template, {
    query: combinedQuery,
    affiliate_tag: provider.affiliate_tag ?? '',
  });

  const items = ingredients.map(ing => ({
    ingredient: ing.canonical,
    link: fillTemplate(provider.url_template, {
      query: ing.search_query,
      affiliate_tag: provider.affiliate_tag ?? '',
    }),
  }));

  return {
    provider: provider.slug,
    display_name: provider.display_name,
    category: 'grocery',
    link: mainLink,
    logo_url: provider.logo_url,
    items,
  };
};

export const buildViaOfficialApi = async (
  provider: Provider,
  ingredients: NormalizedIngredient[],
): Promise<GeneratedLink> => {
  // TODO: Real implementation per provider (Instacart Connect, Amazon PA-API)
  return buildGroceryLink(provider, ingredients);
};
