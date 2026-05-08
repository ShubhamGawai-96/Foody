import { Router, Response } from 'express';
import { z } from 'zod';
import { db } from '../db';
import { requireAuth, AuthedRequest } from '../middleware/auth';

export const authRouter = Router();

const SyncBody = z.object({
  display_name: z.string().min(1).max(60),
  avatar_url: z.string().url().nullish(),
  bio: z.string().max(500).nullish(),
});

authRouter.post('/auth/sync', requireAuth, async (req: AuthedRequest, res: Response, next) => {
  try {
    const body = SyncBody.parse(req.body);
    const { uid, email } = req.user!;
    if (!email) {
      return res.status(400).json({ error: 'email_required' });
    }

    const { rows } = await db.query(
      `
      INSERT INTO users (firebase_uid, email, display_name, avatar_url, bio)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (firebase_uid) DO UPDATE
        SET display_name = EXCLUDED.display_name,
            avatar_url   = COALESCE(EXCLUDED.avatar_url, users.avatar_url),
            bio          = COALESCE(EXCLUDED.bio, users.bio),
            updated_at   = NOW()
      RETURNING firebase_uid, email, display_name, avatar_url, bio,
                has_subscriptions_enabled, subscription_price_cents, subscription_currency,
                is_premium_member, created_at
      `,
      [uid, email, body.display_name, body.avatar_url ?? null, body.bio ?? null],
    );

    res.json({ user: rows[0] });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, async (req: AuthedRequest, res: Response, next) => {
  try {
    const { rows } = await db.query(
      `SELECT firebase_uid, email, display_name, bio, avatar_url,
              has_subscriptions_enabled, subscription_price_cents, subscription_currency,
              is_premium_member, created_at
       FROM users WHERE firebase_uid = $1 AND is_deleted = FALSE`,
      [req.user!.uid],
    );
    if (!rows[0]) return res.status(404).json({ error: 'user_not_found' });
    res.json({ user: rows[0] });
  } catch (err) {
    next(err);
  }
});

const UpdateMeBody = z.object({
  display_name: z.string().min(1).max(60).optional(),
  bio: z.string().max(500).nullish(),
  avatar_url: z.string().url().nullish(),
  has_subscriptions_enabled: z.boolean().optional(),
  subscription_price_cents: z.number().int().min(99).max(99999).optional(),
  subscription_currency: z.string().length(3).optional(),
});

authRouter.patch('/me', requireAuth, async (req: AuthedRequest, res: Response, next) => {
  try {
    const body = UpdateMeBody.parse(req.body);
    const fields: string[] = [];
    const values: unknown[] = [req.user!.uid];
    let i = 2;
    for (const [k, v] of Object.entries(body)) {
      if (v === undefined) continue;
      fields.push(`${k} = $${i++}`);
      values.push(v);
    }
    if (fields.length === 0) return res.json({ ok: true });
    fields.push('updated_at = NOW()');

    const { rows } = await db.query(
      `UPDATE users SET ${fields.join(', ')}
       WHERE firebase_uid = $1 RETURNING *`,
      values,
    );
    res.json({ user: rows[0] });
  } catch (err) {
    next(err);
  }
});
