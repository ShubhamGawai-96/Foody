import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db';
import { requireAuth, optionalAuth, AuthedRequest } from '../middleware/auth';

export const usersRouter = Router();

usersRouter.get('/users/:uid', optionalAuth, async (req: AuthedRequest, res, next) => {
  try {
    const targetUid = req.params.uid;
    const viewerUid = req.user?.uid ?? null;

    const profileQ = db.query(
      `SELECT firebase_uid, display_name, bio, avatar_url,
              has_subscriptions_enabled, subscription_price_cents, subscription_currency,
              created_at
       FROM users WHERE firebase_uid = $1 AND is_deleted = FALSE`,
      [targetUid],
    );

    const countsQ = db.query(
      `SELECT
         (SELECT COUNT(*) FROM follows WHERE followed_uid = $1) AS follower_count,
         (SELECT COUNT(*) FROM follows WHERE follower_uid = $1) AS following_count,
         (SELECT COUNT(*) FROM subscriptions WHERE creator_uid = $1 AND status='active') AS subscriber_count,
         (SELECT COUNT(*) FROM user_recipes WHERE owner_uid = $1 AND status = 'published') AS recipe_count
      `,
      [targetUid],
    );

    const relationQ = viewerUid
      ? db.query(
          `SELECT
             EXISTS(SELECT 1 FROM follows WHERE follower_uid = $1 AND followed_uid = $2) AS is_following,
             EXISTS(SELECT 1 FROM subscriptions
                    WHERE subscriber_uid = $1 AND creator_uid = $2 AND status = 'active') AS is_subscribed
          `,
          [viewerUid, targetUid],
        )
      : Promise.resolve({ rows: [{ is_following: false, is_subscribed: false }] });

    const [profile, counts, relation] = await Promise.all([profileQ, countsQ, relationQ]);
    if (!profile.rows[0]) return res.status(404).json({ error: 'user_not_found' });

    res.json({
      user: profile.rows[0],
      stats: counts.rows[0],
      viewer: relation.rows[0],
    });
  } catch (err) {
    next(err);
  }
});

usersRouter.get('/users/:uid/recipes', optionalAuth, async (req: AuthedRequest, res, next) => {
  try {
    const limit = Math.min(parseInt(String(req.query.limit ?? '20'), 10) || 20, 50);
    const { rows } = await db.query(
      `SELECT id, title, description, cover_image_url, cuisine, category,
              is_premium, view_count, like_count, created_at
       FROM user_recipes
       WHERE owner_uid = $1 AND status = 'published'
       ORDER BY created_at DESC
       LIMIT $2`,
      [req.params.uid, limit],
    );
    res.json({ recipes: rows });
  } catch (err) {
    next(err);
  }
});

// Follow
usersRouter.post('/users/:uid/follow', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const me = req.user!.uid;
    const target = req.params.uid;
    if (me === target) return res.status(400).json({ error: 'cannot_follow_self' });

    await db.query(
      `INSERT INTO follows (follower_uid, followed_uid)
       VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [me, target],
    );
    res.json({ ok: true, is_following: true });
  } catch (err) {
    next(err);
  }
});

usersRouter.delete('/users/:uid/follow', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    await db.query(
      `DELETE FROM follows WHERE follower_uid = $1 AND followed_uid = $2`,
      [req.user!.uid, req.params.uid],
    );
    res.json({ ok: true, is_following: false });
  } catch (err) {
    next(err);
  }
});

// Subscribe (Stripe-ready, schema kept for re-enabling)
usersRouter.post('/users/:uid/subscribe', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const me = req.user!.uid;
    const target = req.params.uid;
    if (me === target) return res.status(400).json({ error: 'cannot_subscribe_self' });

    const { rows: creatorRows } = await db.query(
      `SELECT has_subscriptions_enabled, subscription_price_cents, subscription_currency
       FROM users WHERE firebase_uid = $1`,
      [target],
    );
    const creator = creatorRows[0];
    if (!creator) return res.status(404).json({ error: 'creator_not_found' });
    if (!creator.has_subscriptions_enabled || !creator.subscription_price_cents) {
      return res.status(400).json({ error: 'creator_not_accepting_subscriptions' });
    }

    const initialStatus = process.env.STRIPE_ENABLED === 'true' ? 'pending' : 'active';
    const periodEnd = new Date();
    periodEnd.setMonth(periodEnd.getMonth() + 1);

    const { rows } = await db.query(
      `INSERT INTO subscriptions
         (subscriber_uid, creator_uid, status, current_period_end, price_cents, currency)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (subscriber_uid, creator_uid) DO UPDATE
         SET status = EXCLUDED.status,
             current_period_end = EXCLUDED.current_period_end,
             canceled_at = NULL,
             updated_at = NOW()
       RETURNING *`,
      [
        me,
        target,
        initialStatus,
        periodEnd,
        creator.subscription_price_cents,
        creator.subscription_currency,
      ],
    );

    if (process.env.STRIPE_ENABLED === 'true') {
      return res.json({
        subscription: rows[0],
        checkout_url: 'https://checkout.stripe.com/pay/...',
      });
    }

    res.json({ subscription: rows[0], checkout_url: null });
  } catch (err) {
    next(err);
  }
});

usersRouter.delete('/users/:uid/subscribe', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const { rowCount } = await db.query(
      `UPDATE subscriptions
       SET status = 'canceled', canceled_at = NOW(), updated_at = NOW()
       WHERE subscriber_uid = $1 AND creator_uid = $2 AND status = 'active'`,
      [req.user!.uid, req.params.uid],
    );
    if (rowCount === 0) return res.status(404).json({ error: 'no_active_subscription' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Feed
const FeedQuery = z.object({
  type: z.enum(['following', 'subscribing']).default('following'),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  before: z.string().datetime().optional(),
});

usersRouter.get('/feed', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const q = FeedQuery.parse(req.query);
    const me = req.user!.uid;

    const sourceClause =
      q.type === 'following'
        ? `r.owner_uid IN (SELECT followed_uid FROM follows WHERE follower_uid = $1)`
        : `r.owner_uid IN (SELECT creator_uid FROM subscriptions
                           WHERE subscriber_uid = $1 AND status = 'active')`;

    const beforeClause = q.before ? `AND r.created_at < $3` : '';
    const params: unknown[] = [me, q.limit];
    if (q.before) params.push(q.before);

    const { rows } = await db.query(
      `
      SELECT r.id, r.title, r.description, r.cover_image_url, r.youtube_url,
             r.is_premium, r.cuisine, r.category, r.created_at,
             r.view_count, r.like_count,
             r.owner_uid, u.display_name AS owner_display_name, u.avatar_url AS owner_avatar
      FROM user_recipes r
      JOIN users u ON u.firebase_uid = r.owner_uid
      WHERE r.status = 'published' AND ${sourceClause} ${beforeClause}
      ORDER BY r.created_at DESC
      LIMIT $2
      `,
      params,
    );

    const recipes =
      q.type === 'following'
        ? rows.map(r =>
            r.is_premium
              ? {
                  id: r.id,
                  title: r.title,
                  description: r.description,
                  cover_image_url: r.cover_image_url,
                  cuisine: r.cuisine,
                  category: r.category,
                  is_premium: true,
                  locked: true,
                  owner_uid: r.owner_uid,
                  owner_display_name: r.owner_display_name,
                  owner_avatar: r.owner_avatar,
                  created_at: r.created_at,
                }
              : { ...r, locked: false },
          )
        : rows.map(r => ({ ...r, locked: false }));

    res.json({
      type: q.type,
      recipes,
      next_before: rows.length === q.limit ? rows[rows.length - 1].created_at : null,
    });
  } catch (err) {
    next(err);
  }
});
