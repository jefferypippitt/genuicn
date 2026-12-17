import {
  RecipeNotFoundError,
  getRecipe,
} from "@/features/recipe/recipe-queries";

// Real-time search + extraction runs for up to 55s (TIMEOUT_MS).
export const maxDuration = 60;

const CACHE = "public, s-maxage=300, stale-while-revalidate=3600";

// eslint-disable-next-line sonarjs/function-name -- Next.js route handlers must be named after the HTTP method
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const dish = searchParams.get("dish")?.trim() ?? "";

  if (!dish) {
    return Response.json(
      { error: 'Pass a dish, for example "spaghetti carbonara".' },
      { status: 400 }
    );
  }

  try {
    const data = await getRecipe(dish);
    return Response.json(data, {
      headers: { "Cache-Control": CACHE },
    });
  } catch (error) {
    const status = error instanceof RecipeNotFoundError ? 404 : 502;
    return Response.json(
      {
        error: Error.isError(error) ? error.message : "Recipe search failed.",
      },
      { status }
    );
  }
}
