# Foody — Recipe App

A React Native (Expo) mobile app + Node.js backend. Includes recipe browsing,
user accounts, social features (follow), order/buy integration in 5 countries,
and AdMob monetization.

## Project structure

```
foody/
├── mealapp-mobile/           ← React Native (Expo Router) app
│   ├── app/                  ← screens (file-based routing)
│   ├── src/
│   │   ├── ads/              ← ad managers (App Open, Interstitial)
│   │   ├── api/              ← API clients
│   │   ├── components/       ← UI primitives (Button, EmptyState, skeletons)
│   │   ├── context/          ← AuthContext, AdContext
│   │   ├── hooks/            ← interstitial trigger hooks
│   │   ├── theme/            ← design tokens (colors, spacing, type)
│   │   ├── types/            ← shared TypeScript types
│   │   └── utils/            ← favourites storage helpers
│   ├── app.json              ← Expo config (AdMob, location plugins included)
│   ├── package.json
│   └── .env.example
│
└── mealapp-backend/          ← Node + Express + TypeScript backend
    ├── src/
    │   ├── server.ts         ← entry point
    │   ├── routes/           ← auth, recipes, users routes
    │   ├── middleware/       ← Firebase auth verification
    │   ├── services/         ← Firebase Admin init
    │   └── (link generation, location resolver, providers, etc.)
    ├── migrations/           ← SQL migrations (run in order)
    ├── schema.sql            ← base schema (run first)
    ├── package.json
    └── .env.example
```

## Quick start

### 1. Backend

```bash
cd mealapp-backend
cp .env.example .env
# Edit .env: DATABASE_URL, REDIS_URL, FIREBASE_SERVICE_ACCOUNT or GOOGLE_APPLICATION_CREDENTIALS

npm install

# Make sure Postgres + Redis are running
createdb mealapp
npm run migrate           # runs schema.sql + all migrations in order

npm run dev               # starts on port 3000
```

Sanity check: `curl http://localhost:3000/api/v1/health` → `{"ok":true}`

### 2. Mobile

```bash
cd mealapp-mobile
cp .env.example .env
# Edit .env: EXPO_PUBLIC_API_BASE + Firebase config

npm install

# AdMob requires native code, so dev build (not Expo Go):
npx expo prebuild --clean
npx expo run:ios          # or run:android
```

For first-time testing without AdMob/Firebase, you can comment out
`AdProvider` and `AuthProvider` in `app/_layout.tsx` and the basic
recipe-browsing flow will work standalone.

## What's included

### Recipe browsing (no auth required)
- Home feed with categories and search
- Recipe details with ingredients, steps, and YouTube videos
- Favourites stored locally
- Skeleton loaders + real empty states

### Order & buy (powered by backend)
- Two collapsed action cards inline in recipe details:
  - "Don't feel like cooking?" → food delivery providers
  - "Cooking along?" → grocery providers
- Country-aware (5 countries: India, USA, UAE, UK, Australia)
- Bottom sheet picker for alternative providers
- Backend resolves location via GPS or IP, picks providers from DB

### User accounts (Firebase Auth)
- Sign up / sign in / sign out
- Profile screen with bio, stats, recipes
- Follow other users
- Personal feed of followed users' recipes
- Create your own recipes (with optional YouTube link)
- Report inappropriate content (auto-takedown after 20 reports)

### Subscribe (schema kept, UI hidden)
- Per the current product call, Subscribe button is hidden
- Schema and backend endpoints are intact
- To re-enable: uncomment Subscribe button in `app/profile.tsx` and
  Subscribing tab in `app/feed.tsx`. No data migration needed.

### Ads (AdMob)
- Banner ads at bottom of Home feed and Following feed
- Interstitial every 3rd recipe-details open
- App Open ads disabled (managers kept on disk for re-enable)
- Subscribers automatically see no ads

## Monetization model

Today: Banner + interstitial ads.
Future ready: Per-creator subscriptions (schema in place, just add Stripe).

## Tech stack

- **Mobile:** Expo SDK 52, React Native 0.76, Expo Router 4, TypeScript
- **Backend:** Node 20, Express, TypeScript, Postgres, Redis
- **Auth:** Firebase Auth (mobile SDK + Admin SDK on backend)
- **Ads:** Google AdMob via `react-native-google-mobile-ads`
- **Deep links:** Custom URL templating per provider per country

## Important notes

1. **AdMob in dev:** TestIds are auto-used in `__DEV__`. Don't use real ad
   unit IDs on dev builds — Google will ban your account. Real ads work on
   production builds.
2. **Firebase Admin credentials:** Required for the backend to verify auth
   tokens. Without these, all auth-required endpoints return 401.
3. **Provider URL templates:** These are stored as data in the `providers`
   table. If a provider changes their search URL format, you `UPDATE` the
   row — no redeploy needed.
4. **The mobile app needs a development build** (not Expo Go) for AdMob and
   Firebase native modules. `npx expo prebuild` handles this automatically.

## Adding a new country

```sql
INSERT INTO countries (code, name, currency) VALUES ('SG', 'Singapore', 'SGD');

INSERT INTO providers (slug, display_name, category, integration_type, url_template) VALUES
  ('grabfood', 'GrabFood', 'food_delivery', 'deep_link',
   'https://food.grab.com/sg/en/restaurants?query={query}');

INSERT INTO country_providers (country_code, provider_id, priority)
SELECT 'SG', id, 10 FROM providers WHERE slug = 'grabfood';
```

Done. Mobile app picks it up immediately for users in Singapore.

## What's NOT included (yet)

- Push notifications when followed users post
- Image upload for recipe covers (S3 signed URLs)
- Stripe wiring for actual subscription payments
- Full-text search for recipes/users
- Admin panel for moderating reported content
- Rewarded ads ("watch ad to unlock premium recipe")
