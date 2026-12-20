import { handleError, ok } from "@/lib/api/response";
import { searchGlobalAirports } from "@/lib/airports/catalog";
import { getNetworkSummary } from "@/lib/flights/service";

/** Public airport directory search across global IATA hubs + live MongoDB routes. */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const q = (url.searchParams.get("q") ?? "").slice(0, 80);
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 20, 1), 80);

    const network = await getNetworkSummary().catch(() => null);
    const extra = network ? [...network.origins, ...network.destinations] : [];
    const airports = searchGlobalAirports(q, extra, limit);
    return ok({ airports });
  } catch (error) {
    return handleError(error, "GET_AIRPORTS_ERROR");
  }
}
