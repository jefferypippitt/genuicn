import { getNews, NewsNotFoundError } from "@/features/news/news-queries";
import { isNewsRange } from "@/features/news/news-schema";

/**
News moves faster than a chart's figures, so a topic's headlines are shared for ten minutes.
*/
const CACHE = "public, s-maxage=600, stale-while-revalidate=1800";
const MAX_TOPIC_LENGTH = 120;

const BAD_REQUEST = 400;
const NOT_FOUND = 404;
const UPSTREAM_FAILED = 502;

export const maxDuration = 60;

// eslint-disable-next-line sonarjs/function-name -- Next.js route handlers must be named after the HTTP method
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const topic = searchParams.get("topic")?.trim();
  const range = searchParams.get("range") ?? "week";

  if (!topic || topic.length > MAX_TOPIC_LENGTH || !isNewsRange(range)) {
    return Response.json(
      { error: "Pass a topic, and optionally a range of day, week or month." },
      { status: BAD_REQUEST }
    );
  }

  try {
    return Response.json(await getNews(topic, range), {
      headers: { "Cache-Control": CACHE },
    });
  } catch (error) {
    const status =
      error instanceof NewsNotFoundError ? NOT_FOUND : UPSTREAM_FAILED;
    return Response.json(
      { error: Error.isError(error) ? error.message : "News failed." },
      { status }
    );
  }
}
