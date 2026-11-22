import { catalogueApi } from "./api.server";
import { getCountry } from "./country.server";

/** Products for the selected market, used to resolve RFQ basket lines. */
export async function loadRfqData(request: Request) {
  const country = await getCountry(request);
  if (!country) return { country: null, products: [] };
  return { country, products: await catalogueApi.products(country) };
}
