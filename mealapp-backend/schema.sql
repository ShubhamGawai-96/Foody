-- ============================================================
-- Recipe link service - schema (run first)
-- Run with: psql -d mealapp -f schema.sql
-- ============================================================

CREATE TABLE IF NOT EXISTS countries (
  code         CHAR(2) PRIMARY KEY,
  name         TEXT NOT NULL,
  default_lang TEXT NOT NULL DEFAULT 'en',
  currency     CHAR(3) NOT NULL,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS providers (
  id            SERIAL PRIMARY KEY,
  slug          TEXT UNIQUE NOT NULL,
  display_name  TEXT NOT NULL,
  category      TEXT NOT NULL CHECK (category IN ('food_delivery', 'grocery')),
  logo_url      TEXT,
  integration_type TEXT NOT NULL CHECK (integration_type IN
    ('deep_link', 'affiliate_link', 'official_api')),
  url_template  TEXT NOT NULL,
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS country_providers (
  country_code   CHAR(2) REFERENCES countries(code) ON DELETE CASCADE,
  provider_id    INT REFERENCES providers(id) ON DELETE CASCADE,
  priority       INT NOT NULL DEFAULT 100,
  affiliate_tag  TEXT,
  enabled        BOOLEAN DEFAULT TRUE,
  PRIMARY KEY (country_code, provider_id)
);

CREATE INDEX IF NOT EXISTS idx_country_providers_lookup
  ON country_providers (country_code, enabled, priority);

CREATE TABLE IF NOT EXISTS ingredients (
  id              SERIAL PRIMARY KEY,
  canonical_name  TEXT UNIQUE NOT NULL,
  category        TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ingredient_aliases (
  alias          TEXT PRIMARY KEY,
  ingredient_id  INT REFERENCES ingredients(id) ON DELETE CASCADE,
  language       TEXT DEFAULT 'en'
);

CREATE TABLE IF NOT EXISTS ingredient_country_queries (
  ingredient_id  INT REFERENCES ingredients(id) ON DELETE CASCADE,
  country_code   CHAR(2) REFERENCES countries(code) ON DELETE CASCADE,
  search_query   TEXT NOT NULL,
  PRIMARY KEY (ingredient_id, country_code)
);

CREATE TABLE IF NOT EXISTS location_cache (
  ip            INET PRIMARY KEY,
  country_code  CHAR(2),
  city          TEXT,
  resolved_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Seed: India + USA (UAE/UK/AU added in migration 002)
INSERT INTO countries (code, name, currency) VALUES
  ('IN', 'India', 'INR'),
  ('US', 'United States', 'USD')
ON CONFLICT (code) DO NOTHING;

INSERT INTO providers (slug, display_name, category, integration_type, url_template) VALUES
  ('zomato',    'Zomato',    'food_delivery', 'deep_link',
   'https://www.zomato.com/{city}/restaurants?q={query}'),
  ('swiggy',    'Swiggy',    'food_delivery', 'deep_link',
   'https://www.swiggy.com/search?query={query}'),
  ('blinkit',   'Blinkit',   'grocery',       'deep_link',
   'https://blinkit.com/s/?q={query}'),
  ('zepto',     'Zepto',     'grocery',       'deep_link',
   'https://www.zeptonow.com/search?query={query}'),
  ('amazon_in', 'Amazon',    'grocery',       'affiliate_link',
   'https://www.amazon.in/s?k={query}&tag={affiliate_tag}'),
  ('flipkart',  'Flipkart',  'grocery',       'affiliate_link',
   'https://www.flipkart.com/search?q={query}&affid={affiliate_tag}'),
  ('ubereats',  'Uber Eats', 'food_delivery', 'deep_link',
   'https://www.ubereats.com/search?q={query}'),
  ('doordash',  'DoorDash',  'food_delivery', 'deep_link',
   'https://www.doordash.com/search/store/{query}/'),
  ('instacart', 'Instacart', 'grocery',       'official_api',
   'https://www.instacart.com/store/s?k={query}'),
  ('walmart',   'Walmart',   'grocery',       'affiliate_link',
   'https://www.walmart.com/search?q={query}&affid={affiliate_tag}')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO country_providers (country_code, provider_id, priority, affiliate_tag)
SELECT 'IN', id, p, tag FROM (VALUES
  ('zomato',    10, NULL),
  ('swiggy',    20, NULL),
  ('blinkit',   10, NULL),
  ('zepto',     20, NULL),
  ('amazon_in', 30, 'mealapp-21'),
  ('flipkart',  40, 'mealapp')
) AS v(slug, p, tag)
JOIN providers ON providers.slug = v.slug
ON CONFLICT (country_code, provider_id) DO NOTHING;

INSERT INTO country_providers (country_code, provider_id, priority, affiliate_tag)
SELECT 'US', id, p, tag FROM (VALUES
  ('ubereats',  10, NULL),
  ('doordash',  20, NULL),
  ('instacart', 10, NULL),
  ('walmart',   20, 'mealapp-20')
) AS v(slug, p, tag)
JOIN providers ON providers.slug = v.slug
ON CONFLICT (country_code, provider_id) DO NOTHING;

INSERT INTO ingredients (canonical_name, category) VALUES
  ('paneer', 'dairy'),
  ('butter', 'dairy'),
  ('tomato', 'vegetable'),
  ('cream', 'dairy'),
  ('garam masala', 'spice')
ON CONFLICT (canonical_name) DO NOTHING;
