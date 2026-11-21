import { Accordion as A } from "radix-ui";
import { Plus } from "lucide-react";

export interface AccordionItem {
  q: string;
  a: string;
}

export function Accordion({ items, idPrefix }: { items: AccordionItem[]; idPrefix: string }) {
  return (
    <A.Root type="single" collapsible className="divide-y divide-sand-200 rounded-card border border-sand-200 bg-white">
      {items.map((item, i) => (
        <A.Item key={`${idPrefix}-${i}`} value={`${idPrefix}-${i}`} className="group">
          <A.Header>
            <A.Trigger className="flex w-full items-center justify-between gap-4 px-5 py-4 text-start font-display text-[15px] font-semibold text-ink-900 transition hover:text-saffron-700 sm:px-6 sm:py-5">
              {item.q}
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sand-100 text-ink-900 transition group-data-[state=open]:rotate-45 group-data-[state=open]:bg-saffron-500">
                <Plus className="size-4" aria-hidden="true" />
              </span>
            </A.Trigger>
          </A.Header>
          <A.Content className="overflow-hidden px-5 pb-5 text-[15px] leading-relaxed text-body sm:px-6">
            {item.a}
          </A.Content>
        </A.Item>
      ))}
    </A.Root>
  );
}
