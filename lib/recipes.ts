import rawCatalog from '@/assets/data/recipes_catalog.json';
import { withOfflineReadCache } from '@/lib/offlineSync';
import { supabase } from '@/lib/supabase';
import type { Recipe, RecipeGoal, RecipeMealType } from '@/types/database';

const BASE_RECIPES = rawCatalog as Recipe[];

export interface CreateRecipeInput {
  title: string;
  author_name: string;
  goal: RecipeGoal;
  meal_type: RecipeMealType;
  image_url?: string | null;
  prep_minutes: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  ingredients: string[];
  steps: string[];
}

function buildRatingStatsMap(
  rows: { recipe_id: string; rating: number }[]
): Map<string, { avg: number; count: number }> {
  const agg = new Map<string, { sum: number; count: number }>();
  for (const row of rows) {
    const prev = agg.get(row.recipe_id);
    if (prev) {
      prev.sum += Number(row.rating);
      prev.count += 1;
    } else {
      agg.set(row.recipe_id, { sum: Number(row.rating), count: 1 });
    }
  }
  const out = new Map<string, { avg: number; count: number }>();
  for (const [id, { sum, count }] of agg.entries()) {
    out.set(id, { avg: Math.round((sum / count) * 100) / 100, count });
  }
  return out;
}

export async function fetchRecipes(): Promise<Recipe[]> {
  return withOfflineReadCache(
    'recipes_all',
    async () => {
      const [communityRes, ratingsRes] = await Promise.all([
        supabase
          .from('recipes')
          .select('*')
          .eq('is_community', true)
          .order('created_at', { ascending: false })
          .limit(200),
        supabase.from('recipe_ratings').select('recipe_id, rating').limit(5000),
      ]);

      if (communityRes.error) throw communityRes.error;
      const ratingMap = buildRatingStatsMap(
        ((ratingsRes.data ?? []) as { recipe_id: string; rating: number }[])
      );

      const attachRatings = (list: Recipe[]) =>
        list.map((r) => {
          const st = ratingMap.get(r.id);
          if (!st) return { ...r, avg_rating: 0, rating_count: 0 };
          return { ...r, avg_rating: st.avg, rating_count: st.count };
        });

      const community = attachRatings((communityRes.data ?? []) as Recipe[]);
      const catalog = attachRatings(BASE_RECIPES);

      catalog.sort((a, b) => b.avg_rating - a.avg_rating || b.rating_count - a.rating_count);
      return [...community, ...catalog];
    },
    BASE_RECIPES
  );
}

export async function fetchUserRecipeRatings(
  userId: string
): Promise<Map<string, number>> {
  const entries = await withOfflineReadCache<[string, number][]>(
    `recipe_ratings_${userId}`,
    async () => {
      const { data, error } = await supabase
        .from('recipe_ratings')
        .select('recipe_id, rating')
        .eq('user_id', userId);

      if (error) throw error;
      return (data ?? []).map((row) => [row.recipe_id as string, Number(row.rating)]);
    },
    []
  );
  return new Map(entries);
}

export async function rateRecipe(
  userId: string,
  recipeId: string,
  rating: number
): Promise<{ avg_rating: number; rating_count: number }> {
  const clamped = Math.min(5, Math.max(1, Math.round(rating)));
  const { error } = await supabase.from('recipe_ratings').upsert(
    {
      user_id: userId,
      recipe_id: recipeId,
      rating: clamped,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'recipe_id,user_id' }
  );
  if (error) throw error;

  const { data } = await supabase
    .from('recipe_ratings')
    .select('rating')
    .eq('recipe_id', recipeId);

  const rows = (data ?? []) as { rating: number }[];
  const count = rows.length;
  const sum = rows.reduce((acc, r) => acc + Number(r.rating), 0);
  const avg = count > 0 ? Math.round((sum / count) * 100) / 100 : clamped;

  return { avg_rating: avg, rating_count: count };
}

export function sanitizeHttpsUrl(url: string | null | undefined): string | null {
  const trimmed = url?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export async function createCommunityRecipe(
  userId: string,
  input: CreateRecipeInput
): Promise<Recipe> {
  const safeImageUrl = sanitizeHttpsUrl(input.image_url);
  if (input.image_url?.trim() && !safeImageUrl) {
    throw new Error('La URL de la imagen debe comenzar con https:// y ser válida.');
  }

  const { data, error } = await supabase
    .from('recipes')
    .insert({
      user_id: userId,
      author_name: input.author_name.trim() || 'Atleta GymHabs',
      title: input.title.trim(),
      goal: input.goal,
      meal_type: input.meal_type,
      image_url: safeImageUrl,
      prep_minutes: input.prep_minutes,
      calories: input.calories,
      protein_g: input.protein_g,
      carbs_g: input.carbs_g,
      fat_g: input.fat_g,
      ingredients: input.ingredients,
      steps: input.steps,
      is_community: true,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data as Recipe;
}

export async function deleteCommunityRecipe(recipeId: string): Promise<void> {
  const { error } = await supabase.from('recipes').delete().eq('id', recipeId);
  if (error) throw error;
}
