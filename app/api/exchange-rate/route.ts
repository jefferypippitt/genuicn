import { getExchangeRate } from "@/features/converter/converter-queries";
import { isCurrency } from "@/features/converter/converter-schema";

const CACHE = "public, s-maxage=3600, stale-while-revalidate=21600";

const BAD_REQUEST = 400;
const UPSTREAM_FAILED = 502;

// eslint-disable-next-line sonarjs/function-name -- Next.js route handlers must be named after the HTTP method
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from")?.trim().toUpperCase() ?? "";
  const to = searchParams.get("to")?.trim().toUpperCase() ?? "";

  if (from === to || !(isCurrency(from) && isCurrency(to))) {
    return Response.json(
      { error: "Pass two different currency codes, like from=USD&to=EUR." },
      { status: BAD_REQUEST }
    );
  }

  try {
    return Response.json(await getExchangeRate(from, to), {
      headers: { "Cache-Control": CACHE },
    });
  } catch (error) {
    return Response.json(
      { error: Error.isError(error) ? error.message : "Exchange rate failed." },
      { status: UPSTREAM_FAILED }
    );
  }
}
