import { catalogueApi, isApiUnavailable } from "./api.server";
import { getCountry } from "./country.server";

/** Products for the selected market, used to resolve RFQ basket lines. */
export async function loadRfqData(request: Request) {
  const country = await getCountry(request);
  if (!country) return { country: null, products: [], unavailable: false };
  try {
    return { country, products: await catalogueApi.products(country), unavailable: false };
  } catch (err) {
    // API down: keep the basket page up with a notice instead of the 503 page.
    if (isApiUnavailable(err)) return { country, products: [], unavailable: true };
    throw err;
  }
}
