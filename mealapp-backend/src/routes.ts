import { Router } from 'express';
import { z } from 'zod';
import { resolveLocation } from './location';
import { getProvidersForCountry } from './providers';
import { normalizeIngredients } from './ingredients';
import {
  buildFoodDeliveryLink,
  buildGroceryLink,
  buildViaOfficialApi,
  GeneratedLink,
} from './linkGenerator';

export const router = Router();

const RecipeLinksBody = z.object({
  recipe: z.object({
    id: z.string().optional(),
    name: z.string().min(1),
    ingredients: z.array(z.string().min(1)).default([]),
  }),
  location: z
    .object({
      lat: z.number().optional(),
      lng: z.number().optional(),
    })
    .optional(),
});

router.post('/recipes/links', async (req, res, next) => {
  try {
    const body = RecipeLinksBody.parse(req.body);

    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0].trim() ??
      req.socket.remoteAddress ??
      '';

    const location = await resolveLocation({
      lat: body.location?.lat,
      lng: body.location?.lng,
      ip,
    });

    const [providers, normalizedIngs] = await Promise.all([
      getProvidersForCountry(location.country_code),
      normalizeIngredients(body.recipe.ingredients, location.country_code),
    ]);

    const foodDelivery: GeneratedLink[] = [];
    const grocery: GeneratedLink[] = [];

    for (const p of providers) {
      try {
        if (p.category === 'food_delivery') {
          foodDelivery.push(buildFoodDeliveryLink(p, body.recipe.name, location));
        } else {
          if (p.integration_type === 'official_api') {
            grocery.push(await buildViaOfficialApi(p, normalizedIngs));
          } else {
            grocery.push(buildGroceryLink(p, normalizedIngs));
          }
        }
      } catch (err) {
        console.warn(`Link generation failed for ${p.slug}:`, err);
      }
    }

    res.json({
      location: {
        country: location.country_name,
        country_code: location.country_code,
        city: location.city,
        source: location.source,
      },
      recipe: { name: body.recipe.name },
      food_delivery: foodDelivery,
      grocery,
      ingredients: normalizedIngs,
      fallback: foodDelivery.length === 0 && grocery.length === 0,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/health', (_req, res) => res.json({ ok: true }));
