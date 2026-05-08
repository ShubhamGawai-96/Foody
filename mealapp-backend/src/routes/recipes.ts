import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db';
import { requireAuth, optionalAuth, AuthedRequest } from '../middleware/auth';

export const recipesRouter = Router();

const IngredientSchema = z.object({
  name: z.string().min(1).max(100),
  amount: z.string().max(20).optional(),
  unit: z.string().max(20).optional(),
});

const RecipeBody = z.object({
  title: z.string().min(3).max(120),
  description: z.string().max(2000).nullish(),
  ingredients: z.array(IngredientSchema).min(1).max(50),
  steps: z.array(z.string().min(1).max(2000)).min(1).max(50),
  youtube_url: z
    .string()
    .url()
    .regex(/^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\//)
    .nullish(),
  cover_image_url: z.string().url().nullish(),
  cuisine: z.string().max(50).nullish(),
  category: z.string().max(50).nullish(),
  prep_minutes: z.number().int().min(0).max(1440).nullish(),
  cook_minutes: z.number().int().min(0).max(1440).nullish(),
  servings: z.number().int().min(1).max(100).nullish(),
  is_premium: z.boolean().default(false),
});

const hasActiveSubscription = async (
  viewerUid: string | undefined,
  creatorUid: string,
): Promise<boolean> => {
  if (!viewerUid) return false;
  if (viewerUid === creatorUid) return true;
  const { rows } = await db.query(
    `SELECT 1 FROM subscriptions
     WHERE subscriber_uid = $1 AND creator_uid = $2 AND status = 'active'
     LIMIT 1`,
    [viewerUid, creatorUid],
  );
  return rows.length > 0;
};

const getCreatorPrice = async (uid: string) => {
  const { rows } = await db.query(
    `SELECT subscription_price_cents FROM users WHERE firebase_uid = $1`,
    [uid],
  );
  return rows[0]?.subscription_price_cents ?? null;
};

recipesRouter.post('/recipes', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = RecipeBody.parse(req.body);
    const { rows } = await db.query(
      `
      INSERT INTO user_recipes (
        owner_uid, title, description, ingredients, steps, youtube_url,
        cover_image_url, cuisine, category, prep_minutes, cook_minutes,
        servings, is_premium
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      RETURNING *
      `,
      [
        req.user!.uid,
        body.title,
        body.description ?? null,
        JSON.stringify(body.ingredients),
        JSON.stringify(body.steps),
        body.youtube_url ?? null,
        body.cover_image_url ?? null,
        body.cuisine ?? null,
        body.category ?? null,
        body.prep_minutes ?? null,
        body.cook_minutes ?? null,
        body.servings ?? null,
        body.is_premium,
      ],
    );
    res.status(201).json({ recipe: rows[0] });
  } catch (err) {
    next(err);
  }
});

recipesRouter.get('/recipes/:id', optionalAuth, async (req: AuthedRequest, res, next) => {
  try {
    const { rows } = await db.query(
      `
      SELECT r.*, u.display_name AS owner_display_name, u.avatar_url AS owner_avatar
      FROM user_recipes r
      JOIN users u ON u.firebase_uid = r.owner_uid
      WHERE r.id = $1 AND r.status = 'published'
      `,
      [req.params.id],
    );
    if (!rows[0]) return res.status(404).json({ error: 'recipe_not_found' });
    const recipe = rows[0];

    if (recipe.is_premium) {
      const canView = await hasActiveSubscription(req.user?.uid, recipe.owner_uid);
      if (!canView) {
        return res.json({
          recipe: {
            id: recipe.id,
            owner_uid: recipe.owner_uid,
            owner_display_name: recipe.owner_display_name,
            owner_avatar: recipe.owner_avatar,
            title: recipe.title,
            description: recipe.description,
            cover_image_url: recipe.cover_image_url,
            cuisine: recipe.cuisine,
            category: recipe.category,
            is_premium: true,
            locked: true,
            owner_subscription_price_cents: await getCreatorPrice(recipe.owner_uid),
          },
        });
      }
    }

    db.query('UPDATE user_recipes SET view_count = view_count + 1 WHERE id = $1', [
      recipe.id,
    ]).catch(() => {});

    res.json({ recipe: { ...recipe, locked: false } });
  } catch (err) {
    next(err);
  }
});

recipesRouter.patch('/recipes/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = RecipeBody.partial().parse(req.body);
    const { rows: ownerRows } = await db.query(
      `SELECT owner_uid FROM user_recipes WHERE id = $1`,
      [req.params.id],
    );
    if (!ownerRows[0]) return res.status(404).json({ error: 'recipe_not_found' });
    if (ownerRows[0].owner_uid !== req.user!.uid) {
      return res.status(403).json({ error: 'forbidden' });
    }

    const fields: string[] = [];
    const values: unknown[] = [req.params.id];
    let i = 2;
    for (const [k, v] of Object.entries(body)) {
      if (v === undefined) continue;
      fields.push(`${k} = $${i++}`);
      values.push(
        k === 'ingredients' || k === 'steps' ? JSON.stringify(v) : (v as unknown),
      );
    }
    if (fields.length === 0) return res.json({ ok: true });
    fields.push('updated_at = NOW()');

    const { rows } = await db.query(
      `UPDATE user_recipes SET ${fields.join(', ')} WHERE id = $1 RETURNING *`,
      values,
    );
    res.json({ recipe: rows[0] });
  } catch (err) {
    next(err);
  }
});

recipesRouter.delete('/recipes/:id', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const { rowCount } = await db.query(
      `DELETE FROM user_recipes WHERE id = $1 AND owner_uid = $2`,
      [req.params.id, req.user!.uid],
    );
    if (rowCount === 0) return res.status(404).json({ error: 'recipe_not_found' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

const ReportBody = z.object({
  reason: z.enum(['spam', 'inappropriate', 'copyright', 'misinformation', 'other']),
  details: z.string().max(500).optional(),
});

recipesRouter.post('/recipes/:id/report', requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const body = ReportBody.parse(req.body);
    await db.query(
      `INSERT INTO recipe_reports (recipe_id, reporter_uid, reason, details)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (reporter_uid, recipe_id) DO NOTHING`,
      [req.params.id, req.user!.uid, body.reason, body.details ?? null],
    );
    res.status(202).json({ ok: true });
  } catch (err) {
    next(err);
  }
});
