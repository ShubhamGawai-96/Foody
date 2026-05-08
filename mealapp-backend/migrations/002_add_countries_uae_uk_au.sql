-- Migration 002: Add UAE, UK, Australia
-- Run with: psql $DATABASE_URL -f migrations/002_add_countries_uae_uk_au.sql

INSERT INTO countries (code, name, currency) VALUES
  ('AE', 'United Arab Emirates', 'AED'),
  ('GB', 'United Kingdom', 'GBP'),
  ('AU', 'Australia', 'AUD')
ON CONFLICT (code) DO NOTHING;

INSERT INTO providers (slug, display_name, category, integration_type, url_template) VALUES
  -- UAE
  ('talabat',      'Talabat',     'food_delivery', 'deep_link',
   'https://www.talabat.com/uae/restaurants?query={query}'),
  ('deliveroo_ae', 'Deliveroo',   'food_delivery', 'deep_link',
   'https://deliveroo.ae/search?query={query}'),
  ('careem',       'Careem Food', 'food_delivery', 'deep_link',
   'https://www.careem.com/uae/food/search?query={query}'),
  ('noon_food',    'Noon Food',   'food_delivery', 'deep_link',
   'https://food.noon.com/search?q={query}'),
  ('instashop',    'InstaShop',   'grocery',       'deep_link',
   'https://www.instashop.com/en-ae/search?q={query}'),
  ('noon_ae',      'Noon',        'grocery',       'affiliate_link',
   'https://www.noon.com/uae-en/search?q={query}&affid={affiliate_tag}'),
  ('carrefour_ae', 'Carrefour',   'grocery',       'deep_link',
   'https://www.carrefouruae.com/mafuae/en/search?keyword={query}'),
  ('talabat_mart', 'Talabat Mart', 'grocery',      'deep_link',
   'https://www.talabat.com/uae/grocery?query={query}'),
  -- UK
  ('justeat',      'Just Eat',   'food_delivery', 'deep_link',
   'https://www.just-eat.co.uk/search/{query}'),
  ('deliveroo_uk', 'Deliveroo',  'food_delivery', 'deep_link',
   'https://deliveroo.co.uk/search?query={query}'),
  ('ubereats_uk',  'Uber Eats',  'food_delivery', 'deep_link',
   'https://www.ubereats.com/gb/search?q={query}'),
  ('tesco',        'Tesco',      'grocery',       'deep_link',
   'https://www.tesco.com/groceries/en-GB/search?query={query}'),
  ('sainsburys',   'Sainsbury''s', 'grocery',     'deep_link',
   'https://www.sainsburys.co.uk/gol-ui/SearchResults/{query}'),
  ('ocado',        'Ocado',      'grocery',       'affiliate_link',
   'https://www.ocado.com/search?entry={query}&affid={affiliate_tag}'),
  ('amazon_uk',    'Amazon',     'grocery',       'affiliate_link',
   'https://www.amazon.co.uk/s?k={query}&tag={affiliate_tag}'),
  ('morrisons',    'Morrisons',  'grocery',       'deep_link',
   'https://groceries.morrisons.com/search?entry={query}'),
  -- Australia (Menulog excluded - shut down Nov 26 2025)
  ('ubereats_au',  'Uber Eats',  'food_delivery', 'deep_link',
   'https://www.ubereats.com/au/search?q={query}'),
  ('doordash_au',  'DoorDash',   'food_delivery', 'deep_link',
   'https://www.doordash.com/en-AU/search/{query}/'),
  ('coles',        'Coles',      'grocery',       'deep_link',
   'https://www.coles.com.au/search?q={query}'),
  ('woolworths_au', 'Woolworths', 'grocery',      'deep_link',
   'https://www.woolworths.com.au/shop/search/products?searchTerm={query}'),
  ('amazon_au',    'Amazon',     'grocery',       'affiliate_link',
   'https://www.amazon.com.au/s?k={query}&tag={affiliate_tag}')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO country_providers (country_code, provider_id, priority, affiliate_tag)
SELECT 'AE', id, p, tag FROM (VALUES
  ('talabat',      10, NULL),
  ('deliveroo_ae', 20, NULL),
  ('careem',       30, NULL),
  ('noon_food',    40, NULL),
  ('instashop',    10, NULL),
  ('talabat_mart', 20, NULL),
  ('carrefour_ae', 30, NULL),
  ('noon_ae',      40, 'mealapp-ae')
) AS v(slug, p, tag)
JOIN providers ON providers.slug = v.slug
ON CONFLICT (country_code, provider_id) DO NOTHING;

INSERT INTO country_providers (country_code, provider_id, priority, affiliate_tag)
SELECT 'GB', id, p, tag FROM (VALUES
  ('justeat',      10, NULL),
  ('deliveroo_uk', 20, NULL),
  ('ubereats_uk',  30, NULL),
  ('tesco',        10, NULL),
  ('sainsburys',   20, NULL),
  ('ocado',        30, 'mealapp-uk'),
  ('morrisons',    40, NULL),
  ('amazon_uk',    50, 'mealapp-21')
) AS v(slug, p, tag)
JOIN providers ON providers.slug = v.slug
ON CONFLICT (country_code, provider_id) DO NOTHING;

INSERT INTO country_providers (country_code, provider_id, priority, affiliate_tag)
SELECT 'AU', id, p, tag FROM (VALUES
  ('ubereats_au',   10, NULL),
  ('doordash_au',   20, NULL),
  ('woolworths_au', 10, NULL),
  ('coles',         20, NULL),
  ('amazon_au',     30, 'mealapp-au')
) AS v(slug, p, tag)
JOIN providers ON providers.slug = v.slug
ON CONFLICT (country_code, provider_id) DO NOTHING;
