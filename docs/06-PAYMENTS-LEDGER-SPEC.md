# 06 — Quotations, Invoices, Payments & Ledger Spec (PDF §3, §9, §10)

## Flow
```
RFQ / Service request (New → Under Review)
   └─► Quotation (draft → sent)            RFQ status: Quotation Sent
          └─► customer accepts (link) ─────► RFQ status: Accepted
                 └─► Invoice issued ───────► Ledger DEBIT (invoice total)
                        └─► Payment link (full or partial) sent by email/WhatsApp
                               └─► Hosted gateway page (we never touch card data)
                                      └─► Webhook (verified) ─► Payment = paid
                                             ├─► Invoice amountPaid ↑ → partially_paid / paid
                                             ├─► Ledger CREDIT (payment amount)
                                             ├─► Receipt PDF + email to customer
                                             └─► Notify admins (payment.updated)
   RFQ → Closed when fulfilled or lost
```

## PaymentProvider interface (`apps/api/src/adapters/payments/types.ts`)
```ts
export interface PaymentProvider {
  id: string;                                   // 'mock' | 'stripe' | 'telr' | ...
  supportedCurrencies: ('AED' | 'SAR')[];
  createPaymentSession(input: {
    paymentLinkId: string; amountMinor: number; currency: 'AED' | 'SAR';
    customer: { name: string; email: string }; description: string;
    successUrl: string; cancelUrl: string;
  }): Promise<{ providerRef: string; redirectUrl: string; expiresAt?: Date }>;
  verifyWebhook(req: Request): Promise<{
    eventId: string; providerRef: string; transactionRef: string;
    status: 'paid' | 'failed' | 'refunded' | 'pending';
    amountMinor: number; currency: 'AED' | 'SAR'; method?: string; raw: unknown;
  }>;                                           // throws if signature invalid
  refund?(transactionRef: string, amountMinor: number): Promise<void>;
}
```

## Hard rules
1. **Only verified webhooks** change payment/invoice/ledger state. The success redirect page only *displays* status (polls).
2. **Idempotency**: unique index on `payments.transactionRef`; processing the same event twice is a no-op. The webhook route verifies the signature, saves the raw event, returns `200` quickly and puts a job on the BullMQ `webhook` queue. The worker applies all updates inside one **MongoDB transaction** (`session.withTransaction`): payment + invoice + ledger credit + payment-link status.
3. **Amount check**: webhook amount/currency must equal the payment-link amount/currency. On a mismatch, save the payment with the status the provider reported, set `flagged: true` + `flagReason`, **do not** update the invoice or post to the ledger, and notify accounts. `flagged` is a separate boolean, not a payment status — statuses stay exactly Pending, Paid, Failed, Refunded.
4. **No card data**: no card inputs in our UI; no card numbers in logs or DB.
5. **Payable docs only**: links can be created only for `quotations.status = accepted` or `invoices.status ∈ {issued, partially_paid}`; amount ≤ outstanding.
6. **Partial payments**: admin chooses full / fixed amount / % (if `allowPartial` on invoice).
7. **Refunds**: status `refunded`; ledger `refund` debit entry; invoice amountPaid reduced.
8. **Ledger is append-only**: no update/delete access for anyone; corrections = `adjustment` entry with required `reason`; audit-logged.
9. **Per-currency balances**: never sum AED and SAR together.
10. **Sequential invoice numbers** per country/year using `counters` inside a transaction (no gaps from race conditions).
11. Statements show: opening balance, entries in range (date, type, reference, debit, credit, running balance), closing balance, currency, and footer: *"This statement is a record of your business account with BinShahid Trading for reconciliation purposes and is not a banking service."*

## Required tests
- Ledger posting for invoice, payment, partial payment, refund, adjustment.
- Balance per currency; running balance on statement.
- Webhook: invalid signature rejected; duplicate event ignored; amount mismatch flagged.
- Access: customer A cannot fetch customer B's invoice, payment, ledger, statement (API + portal pages).
- Invoice numbering under concurrent creation (no duplicates) using the atomic `counters` `$inc`.
- Transaction rollback: if the ledger write fails, the payment and invoice changes roll back too.
- Webhook job retried by BullMQ after a crash doesn't double-post.
- Ledger model rejects update and delete operations.
