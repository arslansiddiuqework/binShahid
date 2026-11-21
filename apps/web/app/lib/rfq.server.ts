import { getCountry } from "./country.server";
import { getPublicConfig } from "./config.server";
import { listProducts } from "./catalogue.server";

/** Products for the selected market, used to resolve RFQ basket lines. */
export async function loadRfqData(request: Request) {
  const country = await getCountry(request);
  if (!country) return { country: null, products: [] };
  return { country, products: listProducts({ country, showPricesPublic: getPublicConfig().flags.showPricesPublic }) };
}
