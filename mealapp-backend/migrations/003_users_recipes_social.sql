-- Migration 003: Users, recipes, follows, subscriptions, reports

CREATE TABLE IF NOT EXISTS users (
  firebase_uid    TEXT PRIMARY KEY,
  email           TEXT UNIQUE NOT NULL,
  display_name    TEXT NOT NULL,
  bio             TEXT,
  avatar_url      TEXT,
  has_subscriptions_enabled BOOLEAN DEFAULT FALSE,
  subscription_price_cents  INT,
  subscription_currency     CHAR(3),
  is_premium_member         BOOLEAN DEFAULT FALSE,
  is_deleted      BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email) WHERE is_deleted = FALSE;

CREATE TABLE IF NOT EXISTS user_recipes (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_uid       TEXT NOT NULL REFERENCES users(firebase_uid) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  description     TEXT,
  ingredients     JSONB NOT NULL DEFAULT '[]'::jsonb,
  steps           JSONB NOT NULL DEFAULT '[]'::jsonb,
  youtube_url     TEXT,
  cover_image_url TEXT,
  cuisine         TEXT,
  category        TEXT,
  prep_minutes    INT,
  cook_minutes    INT,
  servings        INT,
  is_premium      BOOLEAN DEFAULT FALSE,
  status          TEXT NOT NULL DEFAULT 'published'
                  CHECK (status IN ('published', 'taken_down', 'hidden_by_owner')),
  view_count      INT DEFAULT 0,
  like_count      INT DEFAULT 0,
  report_count    INT DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_recipes_owner
  ON user_recipes(owner_uid, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_recipes_published
  ON user_recipes(status, created_at DESC) WHERE status = 'published';

ALTER TABLE user_recipes
  DROP CONSTRAINT IF EXISTS user_recipes_youtube_format;
ALTER TABLE user_recipes
  ADD CONSTRAINT user_recipes_youtube_format
  CHECK (
    youtube_url IS NULL
    OR youtube_url ~ '^https?://(www\.)?(youtube\.com/(watch\?v=|shorts/|embed/)|youtu\.be/)'
  );

CREATE TABLE IF NOT EXISTS follows (
  follower_uid    TEXT NOT NULL REFERENCES users(firebase_uid) ON DELETE CASCADE,
  followed_uid    TEXT NOT NULL REFERENCES users(firebase_uid) ON DELETE CASCADE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (follower_uid, followed_uid),
  CHECK (follower_uid <> followed_uid)
);

CREATE INDEX IF NOT EXISTS idx_follows_followed
  ON follows(followed_uid, created_at DESC);

CREATE TABLE IF NOT EXISTS subscriptions (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscriber_uid           TEXT NOT NULL REFERENCES users(firebase_uid) ON DELETE CASCADE,
  creator_uid              TEXT NOT NULL REFERENCES users(firebase_uid) ON DELETE CASCADE,
  stripe_subscription_id   TEXT UNIQUE,
  stripe_customer_id       TEXT,
  status                   TEXT NOT NULL DEFAULT 'pending'
                           CHECK (status IN ('pending','active','canceled','past_due','expired')),
  current_period_end       TIMESTAMPTZ,
  canceled_at              TIMESTAMPTZ,
  price_cents              INT NOT NULL,
  currency                 CHAR(3) NOT NULL,
  created_at               TIMESTAMPTZ DEFAULT NOW(),
  updated_at               TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (subscriber_uid, creator_uid)
);

CREATE INDEX IF NOT EXISTS idx_subs_creator_active
  ON subscriptions(creator_uid) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_subs_subscriber_active
  ON subscriptions(subscriber_uid) WHERE status = 'active';

CREATE TABLE IF NOT EXISTS recipe_reports (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id       UUID NOT NULL REFERENCES user_recipes(id) ON DELETE CASCADE,
  reporter_uid    TEXT NOT NULL REFERENCES users(firebase_uid) ON DELETE CASCADE,
  reason          TEXT NOT NULL CHECK (reason IN
    ('spam', 'inappropriate', 'copyright', 'misinformation', 'other')),
  details         TEXT,
  status          TEXT NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending','reviewed_kept','reviewed_removed')),
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  reviewed_at     TIMESTAMPTZ,
  UNIQUE (reporter_uid, recipe_id)
);

CREATE INDEX IF NOT EXISTS idx_recipe_reports_pending
  ON recipe_reports(created_at DESC) WHERE status = 'pending';

CREATE OR REPLACE FUNCTION update_recipe_report_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE user_recipes SET report_count = report_count + 1
    WHERE id = NEW.recipe_id;
    UPDATE user_recipes SET status = 'taken_down'
    WHERE id = NEW.recipe_id AND report_count >= 5 AND status = 'published';
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE user_recipes SET report_count = GREATEST(report_count - 1, 0)
    WHERE id = OLD.recipe_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_recipe_report_count ON recipe_reports;
CREATE TRIGGER trg_recipe_report_count
AFTER INSERT OR DELETE ON recipe_reports
FOR EACH ROW EXECUTE FUNCTION update_recipe_report_count();

CREATE OR REPLACE VIEW user_feed_sources AS
SELECT follower_uid AS viewer_uid, followed_uid AS source_uid, 'following' AS source_type
FROM follows
UNION ALL
SELECT subscriber_uid AS viewer_uid, creator_uid AS source_uid, 'subscribing' AS source_type
FROM subscriptions WHERE status = 'active';
