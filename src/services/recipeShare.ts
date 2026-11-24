import { Recipe } from '../types';
import { downloadJsonFile } from './export';

export const RECIPE_SHARE_TYPE = 'kukito-recipe';

export interface RecipeSharePayload {
  type: typeof RECIPE_SHARE_TYPE;
  version: 1;
  sharedAt: string;
  recipe: Recipe;
}

export interface ParsedRecipeShare {
  recipe: Recipe;
  sharedAt: string;
}

export type ShareRecipeResult = 'shared' | 'downloaded' | 'dismissed' | 'failed';

const invalid = (detail: string) => new Error(`Invalid recipe file: ${detail}`);

interface BuiltShare {
  json: string;
  filename: string;
  sharedAt: string;
}

function buildShare(recipe: Recipe): BuiltShare {
  const sharedAt = new Date().toISOString();
  const payload: RecipeSharePayload = {
    type: RECIPE_SHARE_TYPE,
    version: 1,
    sharedAt,
    recipe,
  };
  const json = JSON.stringify(payload, null, 2);
  const slug =
    recipe.title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'recipe';
  const filename = `kukito-recipe-${slug}-${sharedAt.split('T')[0]}.json`;
  return { json, filename, sharedAt };
}

export function buildRecipeShareFile(recipe: Recipe): File {
  const { json, filename } = buildShare(recipe);
  return new File([json], filename, { type: 'application/json' });
}

/**
 * Cheap sniff used by file-picker flows to route a picked file to the recipe
 * preview instead of the full-data import path. Never throws.
 */
export function isRecipeShareFile(jsonString: string): boolean {
  try {
    const parsed = JSON.parse(jsonString);
    return (
      !!parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      parsed.type === RECIPE_SHARE_TYPE
    );
  } catch {
    return false;
  }
}

/**
 * Validates a single-recipe share payload. Throws `Invalid recipe file: …`
 * messages. Validation is strict because the preview, RecipeCard, CookingGuide,
 * and RecipeModal all dereference these fields — a malformed record persisted to
 * localStorage would crash the app on load (same rationale as Phase 1 imports).
 */
export function parseRecipeShare(jsonString: string): ParsedRecipeShare {
  let parsed: any;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    throw invalid('not valid JSON');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw invalid('not a JSON object');
  }
  if (parsed.type !== RECIPE_SHARE_TYPE) {
    if (parsed.version !== undefined && parsed.data !== undefined) {
      throw invalid('this is a full Kukito data export — import it from Settings → Data Sync');
    }
    throw invalid('not a Kukito recipe share file');
  }
  if (parsed.version !== 1) {
    throw invalid(
      `unsupported version ${JSON.stringify(parsed.version)} — ` +
        'the file was created by a newer version of Kukito!'
    );
  }
  if (typeof parsed.sharedAt !== 'string' || parsed.sharedAt.trim() === '') {
    throw invalid('missing sharedAt');
  }

  const recipe = parsed.recipe;
  if (!recipe || typeof recipe !== 'object' || Array.isArray(recipe)) {
    throw invalid('missing recipe');
  }
  if (typeof recipe.id !== 'string' || recipe.id.trim() === '') {
    throw invalid('recipe.id must be a non-empty string');
  }
  if (typeof recipe.title !== 'string') {
    throw invalid('recipe.title must be a string');
  }

  if (!Array.isArray(recipe.ingredients)) {
    throw invalid('recipe.ingredients must be an array');
  }
  recipe.ingredients.forEach((ing: any, i: number) => {
    if (!ing || typeof ing !== 'object') {
      throw invalid(`recipe.ingredients[${i}] must be an object`);
    }
    if (typeof ing.name !== 'string') {
      throw invalid(`recipe.ingredients[${i}].name must be a string`);
    }
    if (typeof ing.amount !== 'number' || !Number.isFinite(ing.amount)) {
      throw invalid(`recipe.ingredients[${i}].amount must be a number`);
    }
    if (typeof ing.unit !== 'string') {
      throw invalid(`recipe.ingredients[${i}].unit must be a string`);
    }
  });

  if (!Array.isArray(recipe.steps)) {
    throw invalid('recipe.steps must be an array');
  }
  recipe.steps.forEach((step: any, i: number) => {
    if (!step || typeof step !== 'object') {
      throw invalid(`recipe.steps[${i}] must be an object`);
    }
    if (typeof step.headline !== 'string') {
      throw invalid(`recipe.steps[${i}].headline must be a string`);
    }
    if (typeof step.description !== 'string') {
      throw invalid(`recipe.steps[${i}].description must be a string`);
    }
    if (
      !Array.isArray(step.ingredientNames) ||
      step.ingredientNames.some((n: any) => typeof n !== 'string')
    ) {
      throw invalid(`recipe.steps[${i}].ingredientNames must be an array of strings`);
    }
  });

  if (!Array.isArray(recipe.equipment) || recipe.equipment.some((t: any) => typeof t !== 'string')) {
    throw invalid('recipe.equipment must be an array of strings');
  }
  if (
    recipe.tips !== undefined &&
    (!Array.isArray(recipe.tips) || recipe.tips.some((t: any) => typeof t !== 'string'))
  ) {
    throw invalid('recipe.tips must be an array of strings');
  }

  // Scalar fields rendered directly by RecipeShareModal/RecipeCard/RecipeDetailModal.
  // Non-primitive values pass a bare `as Recipe` cast and crash React (no error
  // boundary) when rendered — a crafted file with `cuisine: {}` even survives
  // "Add to Collection" and crash-loops the Recipes tab. Undefined is render-safe.
  for (const field of ['description', 'cuisine', 'difficulty'] as const) {
    const value = recipe[field];
    if (value !== undefined && typeof value !== 'string') {
      throw invalid(`recipe.${field} must be a string`);
    }
  }
  for (const field of ['servings', 'prepTimeMinutes', 'cookTimeMinutes'] as const) {
    const value = recipe[field];
    if (value !== undefined && (typeof value !== 'number' || !Number.isFinite(value))) {
      throw invalid(`recipe.${field} must be a number`);
    }
  }

  return { recipe: recipe as Recipe, sharedAt: parsed.sharedAt };
}

/**
 * Receiver-side add rule: keep the incoming recipe's original id when it is
 * free (so a later full sync recognizes it), otherwise add a copy with a fresh
 * id — never overwrite existing data (mirrors Phase 1 merge semantics).
 * Pure and side-effect free so it can be smoke-tested.
 */
export function addSharedRecipeToCollection(existing: Recipe[], incoming: Recipe): Recipe[] {
  const idExists = existing.some((r) => r.id === incoming.id);
  const toAdd = idExists ? { ...incoming, id: 'recipe-' + Date.now() } : incoming;
  return [toAdd, ...existing];
}

/**
 * Hands the recipe file to the OS share sheet when supported, otherwise falls
 * back to downloading the same file so it can still be sent through any
 * channel. A user dismissing the share sheet is not an error.
 */
export async function shareRecipe(recipe: Recipe): Promise<ShareRecipeResult> {
  let file: File;
  let json: string;
  try {
    const built = buildShare(recipe);
    json = built.json;
    file = new File([built.json], built.filename, { type: 'application/json' });
  } catch {
    return 'failed';
  }

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({ files: [file], title: recipe.title });
      return 'shared';
    } catch (err) {
      if (err && typeof err === 'object' && (err as any).name === 'AbortError') {
        return 'dismissed';
      }
      // Any other share failure falls through to the download fallback
    }
  }

  try {
    downloadJsonFile(file.name, json);
    return 'downloaded';
  } catch {
    return 'failed';
  }
}
