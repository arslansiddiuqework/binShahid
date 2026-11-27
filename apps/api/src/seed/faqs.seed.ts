import type { FaqCategory } from "@binshahid/shared/schemas";

/**
 * Starter FAQs for local/staging (T1.04). Drafted from the website copy — the client must review
 * and approve them in the admin before launch (AI-02: the assistant only uses published FAQs).
 */
export const SEED_FAQS: { question: string; answer: string; category: FaqCategory; order: number }[] = [
  {
    "question": "Which products can I request for FBA?",
    "answer": "Only products marked FBA-eligible in our catalogue for your market. If you need something else, send a general enquiry and our team will advise.",
    "category": "fba_fbn",
    "order": 0
  },
  {
    "question": "Can you secure Amazon approval for my products?",
    "answer": "No. Requirements, approvals and acceptance are decided by Amazon under its rules. We help prepare products to the requirements you share with us.",
    "category": "fba_fbn",
    "order": 1
  },
  {
    "question": "How is the price worked out?",
    "answer": "We send an itemised quotation based on the products, quantities and preparation you request.",
    "category": "fba_fbn",
    "order": 2
  },
  {
    "question": "Which products can I request for FBN?",
    "answer": "Products marked FBN-eligible in our catalogue for your market.",
    "category": "fba_fbn",
    "order": 0
  },
  {
    "question": "Will Noon accept my shipment?",
    "answer": "Acceptance is decided by Noon under its rules. We prepare products to the requirements you share with us.",
    "category": "fba_fbn",
    "order": 1
  },
  {
    "question": "Can I combine FBN with wholesale supply?",
    "answer": "Each RFQ uses one supply model. You can send separate requests for Noon FBN and Wholesale Supply.",
    "category": "fba_fbn",
    "order": 2
  },
  {
    "question": "Do I need to know the supplier?",
    "answer": "No. If you already have a supplier, share their details. If not, describe the product and we'll look for options.",
    "category": "china",
    "order": 0
  },
  {
    "question": "How long will shipping take?",
    "answer": "It depends on the method, route and season. We confirm the expected timing in your quotation rather than estimating here.",
    "category": "china",
    "order": 1
  },
  {
    "question": "Are duties and taxes included?",
    "answer": "Where they apply, duties and taxes are shown as a separate line in your quotation.",
    "category": "china",
    "order": 2
  },
  {
    "question": "Can I see my stock levels?",
    "answer": "Our team keeps records of inbound receipts, stock movements and dispatches, and can share them with you on request.",
    "category": "3pl",
    "order": 0
  },
  {
    "question": "Is there a minimum volume?",
    "answer": "Minimum charges may apply to some services. They are shown in your quotation.",
    "category": "3pl",
    "order": 1
  },
  {
    "question": "Which countries do you cover?",
    "answer": "We support customers in the UAE and KSA.",
    "category": "3pl",
    "order": 2
  },
  {
    "question": "Do you work on Amazon and Noon?",
    "answer": "Yes. We support Amazon and Noon stores in the UAE and KSA.",
    "category": "va",
    "order": 0
  },
  {
    "question": "Can you improve existing listings?",
    "answer": "Yes. Listing optimisation and SEO content are part of our VA services.",
    "category": "va",
    "order": 1
  },
  {
    "question": "Will optimised listings rank higher?",
    "answer": "Ranking depends on each marketplace's systems. We focus on accurate, well-structured content.",
    "category": "va",
    "order": 2
  },
  {
    "question": "Can you get my brand registered?",
    "answer": "Brand registry is decided by Amazon and the relevant authorities. We can help you prepare, but the outcome is theirs to decide.",
    "category": "private_label_amazon",
    "order": 0
  },
  {
    "question": "Do I need a product idea first?",
    "answer": "No. You can start with a category or goal and we'll research options with you.",
    "category": "private_label_amazon",
    "order": 1
  },
  {
    "question": "What does it cost?",
    "answer": "Private label projects are quoted after we agree the scope.",
    "category": "private_label_amazon",
    "order": 2
  },
  {
    "question": "Will Noon approve my brand?",
    "answer": "Approvals are decided by Noon under its rules. We help you understand and prepare for its brand requirements.",
    "category": "private_label_noon",
    "order": 0
  },
  {
    "question": "Can you help with packaging?",
    "answer": "Yes. We coordinate packaging and label details with your supplier.",
    "category": "private_label_noon",
    "order": 1
  },
  {
    "question": "Do you work with brands in both markets?",
    "answer": "Yes, we support sellers in the UAE and KSA.",
    "category": "private_label_noon",
    "order": 2
  },
  {
    "question": "Which countries do you serve?",
    "answer": "We serve businesses in the United Arab Emirates and the Kingdom of Saudi Arabia only.",
    "category": "general",
    "order": 0
  },
  {
    "question": "Are the prices on the website final?",
    "answer": "No. Wholesale prices are shown to registered customers after they log in. They are indicative and subject to confirmation in your final quotation. Visitors can request a quote through the RFQ basket, WhatsApp or our assistant.",
    "category": "wholesale",
    "order": 0
  },
  {
    "question": "What is a minimum order quantity (MOQ)?",
    "answer": "Each product has a minimum order quantity for your market, shown on the product page. Your RFQ needs at least that quantity for each product.",
    "category": "moq",
    "order": 0
  },
  {
    "question": "Can I buy a single item online?",
    "answer": "No. We supply businesses through quotations: add products to your RFQ basket, choose Wholesale Supply, Amazon FBA or Noon FBN, and our team sends a quotation.",
    "category": "wholesale",
    "order": 1
  }
];
