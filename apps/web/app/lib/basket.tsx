import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Country } from "@binshahid/shared/enums";

/** One RFQ basket line. Product details are re-read from the catalogue when displayed. */
export interface BasketLine {
  productId: string;
  slug: string;
  sku: string;
  qty: number;
}

type Baskets = Record<Country, BasketLine[]>;

const STORAGE_KEY = "bst_rfq_basket_v1";
const EMPTY: Baskets = { AE: [], SA: [] };

interface BasketContextValue {
  lines: BasketLine[];
  count: number;
  ready: boolean;
  upsert: (line: BasketLine) => void;
  setQty: (productId: string, qty: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
}

const BasketContext = createContext<BasketContextValue | null>(null);

function read(): Baskets {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<Baskets>;
    return { AE: parsed.AE ?? [], SA: parsed.SA ?? [] };
  } catch {
    return EMPTY;
  }
}

/**
 * RFQ basket kept in the browser, one basket per market (CAT-03).
 * Server-side persistence arrives with the RFQ API (T2.05).
 */
export function BasketProvider({ country, children }: { country: Country | null; children: ReactNode }) {
  const [baskets, setBaskets] = useState<Baskets>(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setBaskets(read());
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setBaskets(read());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const update = useCallback(
    (fn: (lines: BasketLine[]) => BasketLine[]) => {
      if (!country) return;
      setBaskets((prev) => {
        const next = { ...prev, [country]: fn(prev[country]) };
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          /* storage unavailable: keep in memory */
        }
        return next;
      });
    },
    [country],
  );

  const value = useMemo<BasketContextValue>(() => {
    const lines = country ? baskets[country] : [];
    return {
      lines,
      count: lines.length,
      ready,
      upsert: (line) =>
        update((ls) => {
          const i = ls.findIndex((l) => l.productId === line.productId);
          if (i === -1) return [...ls, line];
          const copy = [...ls];
          copy[i] = line;
          return copy;
        }),
      setQty: (productId, qty) => update((ls) => ls.map((l) => (l.productId === productId ? { ...l, qty } : l))),
      remove: (productId) => update((ls) => ls.filter((l) => l.productId !== productId)),
      clear: () => update(() => []),
    };
  }, [baskets, country, ready, update]);

  return <BasketContext.Provider value={value}>{children}</BasketContext.Provider>;
}

export function useBasket(): BasketContextValue {
  const ctx = useContext(BasketContext);
  if (!ctx) throw new Error("useBasket must be used inside BasketProvider");
  return ctx;
}
