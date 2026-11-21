import { multiplyMinor, tierForQty } from "@binshahid/shared/money";
import { moqError } from "@binshahid/shared/schemas";
import type { BasketLine } from "./basket";
import type { PublicProduct } from "./catalogue";

export interface ResolvedLine {
  line: BasketLine;
  product: PublicProduct | undefined;
  error: string | null;
  unitPriceMinor: number | null;
  totalMinor: number | null;
}

export function resolveLines(lines: BasketLine[], products: PublicProduct[]): ResolvedLine[] {
  return lines.map((line) => {
    const product = products.find((p) => p.id === line.productId);
    if (!product) return { line, product, error: "unavailable", unitPriceMinor: null, totalMinor: null };
    const error = moqError(line.qty, product.moq);
    const tier = tierForQty(product.priceTiers, line.qty);
    const unitPriceMinor = tier?.unitPriceMinor ?? null;
    return { line, product, error, unitPriceMinor, totalMinor: unitPriceMinor !== null && !error ? multiplyMinor(unitPriceMinor, line.qty) : null };
  });
}
