import type { LegalPageKey, PageKey, ServiceContent, ServiceKey } from "@binshahid/shared/schemas";

/**
 * Starter CMS content (T1.01), copied from the website's current copy. Editable in the admin;
 * [PLACEHOLDER] text must be replaced with client content before launch (T5.01).
 */
export const SEED_SERVICES: Record<ServiceKey, ServiceContent> = {
  "amazonFba": {
    "title": "Supply and preparation for Amazon FBA",
    "intro": "Choose eligible products from our catalogue and tell us your destination market and preparation needs. We review your request and send a quotation before any supply is confirmed.",
    "metaTitle": "Amazon FBA preparation and supply | BinShahid Nexus",
    "metaDescription": "Request eligible products for Amazon FBA in the UAE or KSA, with preparation such as labelling, FNSKU barcodes, polybagging and bundling.",
    "highlightsTitle": "What's included",
    "highlights": [
      {
        "title": "Eligible products only",
        "body": "Request from products marked as FBA-eligible in our catalogue."
      },
      {
        "title": "Preparation options",
        "body": "Labelling, FNSKU barcodes, polybagging, bundling and repacking on request."
      },
      {
        "title": "UAE or KSA destination",
        "body": "Tell us which Amazon marketplace you're sending to."
      },
      {
        "title": "Quoted first",
        "body": "Every request is reviewed and quoted. Nothing is confirmed automatically."
      }
    ],
    "processTitle": "How an FBA request works",
    "processSteps": [
      {
        "title": "Choose products",
        "body": "Select eligible products and enter quantities."
      },
      {
        "title": "Tell us your prep needs",
        "body": "Pick the preparation you need and add any notes."
      },
      {
        "title": "Review and quotation",
        "body": "Our team checks the details and sends a quotation."
      },
      {
        "title": "Preparation and dispatch",
        "body": "After acceptance, we prepare and coordinate the shipment."
      }
    ]
  },
  "noonFbn": {
    "title": "Supply and preparation for Noon FBN",
    "intro": "Request FBN-eligible products for the UAE or KSA and tell us how they should be prepared. Our team reviews every request and sends a quotation first.",
    "metaTitle": "Noon FBN preparation and supply | BinShahid Nexus",
    "metaDescription": "Request eligible products for Fulfilled by Noon (FBN) in the UAE or KSA, with labelling, barcode, polybag and bundling preparation.",
    "highlightsTitle": "What's included",
    "highlights": [
      {
        "title": "FBN-eligible products",
        "body": "Choose from products marked as eligible for Noon FBN."
      },
      {
        "title": "Preparation on request",
        "body": "Labelling, barcodes, polybagging, bundling and repacking."
      },
      {
        "title": "UAE or KSA",
        "body": "Send to the Noon marketplace you sell on."
      },
      {
        "title": "Reviewed by our team",
        "body": "No automatic confirmation — every request is quoted."
      }
    ],
    "processTitle": "How an FBN request works",
    "processSteps": [
      {
        "title": "Choose products",
        "body": "Select FBN-eligible products and quantities."
      },
      {
        "title": "Share prep requirements",
        "body": "Tell us the preparation Noon requires for your listing."
      },
      {
        "title": "Review and quotation",
        "body": "We confirm the details and send a quotation."
      },
      {
        "title": "Preparation and dispatch",
        "body": "After acceptance, we prepare and coordinate delivery to Noon."
      }
    ]
  },
  "china": {
    "title": "Source in China. Ship to the UAE or KSA.",
    "intro": "Tell us what you're looking for — or which supplier you already use — and where it needs to go. We send an itemised quotation that separates product, freight and destination costs.",
    "metaTitle": "China sourcing and logistics to the UAE and KSA | BinShahid Nexus",
    "metaDescription": "Product and supplier sourcing in China with logistics to the UAE or KSA by sea, air or express courier. Request an itemised quotation.",
    "highlightsTitle": "What we can help with",
    "highlights": [
      {
        "title": "Product and supplier sourcing",
        "body": "Find products and suppliers, or work with a supplier you already know."
      },
      {
        "title": "Sea, air or express",
        "body": "Choose a shipping method, or let us recommend one."
      },
      {
        "title": "UAE or KSA destination",
        "body": "Tell us the destination — a warehouse, port or address — and we'll quote the options available."
      },
      {
        "title": "Itemised quotations",
        "body": "Product cost, China local charges, freight and destination charges listed separately."
      }
    ],
    "processTitle": "How sourcing works",
    "processSteps": [
      {
        "title": "Share your requirement",
        "body": "Product type, quantities, cartons, dimensions and weight."
      },
      {
        "title": "Sourcing and checks",
        "body": "We look for suitable products or contact your supplier."
      },
      {
        "title": "Itemised quotation",
        "body": "You receive a quotation with each cost line shown."
      },
      {
        "title": "Shipping to UAE or KSA",
        "body": "After acceptance, we coordinate shipping to your destination."
      }
    ]
  },
  "threePl": {
    "title": "Warehousing and fulfilment support, quoted for your volumes",
    "intro": "Store and handle your stock with us. Tell us your products, monthly volumes and the services you need, and we'll send a quotation for your requirements.",
    "metaTitle": "3PL warehousing and fulfilment services | BinShahid Nexus",
    "metaDescription": "Third-party logistics in the UAE and KSA: warehousing, storage, inbound receiving, inventory handling, pick and pack, labelling, FNSKU, bundling and repacking.",
    "highlightsTitle": "Our 3PL services",
    "highlights": [],
    "processTitle": "How onboarding works",
    "processSteps": [
      {
        "title": "Tell us your requirement",
        "body": "Products, monthly volume and the services you need."
      },
      {
        "title": "Quotation",
        "body": "We send a quotation with the units and conditions that apply."
      },
      {
        "title": "Inbound receiving",
        "body": "After acceptance, we receive your stock and record it."
      },
      {
        "title": "Ongoing operations",
        "body": "Storage, pick and pack and dispatch coordination as agreed."
      }
    ]
  },
  "va": {
    "title": "Marketplace support for your Amazon and Noon stores",
    "intro": "Hand day-to-day marketplace work to our team — from listings and content to catalogue updates and customer messages.",
    "metaTitle": "Virtual assistant for Amazon and Noon sellers | BinShahid Nexus",
    "metaDescription": "Virtual assistant support for Amazon and Noon: account support, listing creation and optimisation, SEO content, catalogue management, store operations and customer support.",
    "highlightsTitle": "What our VAs handle",
    "highlights": [],
    "processTitle": "How we get started",
    "processSteps": [
      {
        "title": "Tell us about your store",
        "body": "Marketplaces, number of SKUs and the help you need."
      },
      {
        "title": "Proposal and quotation",
        "body": "We recommend a package and send a quotation."
      },
      {
        "title": "Onboarding",
        "body": "We agree access, priorities and how we'll report progress."
      },
      {
        "title": "Ongoing support",
        "body": "Your VA works through the agreed tasks."
      }
    ],
    "packages": [
      {
        "tier": "basic",
        "title": "Basic",
        "body": "[PLACEHOLDER] Essential support for a smaller store.",
        "items": ["[PLACEHOLDER] Listing updates", "[PLACEHOLDER] Order and customer message support", "[PLACEHOLDER] Amazon or Noon"],
        "monthlyPriceMinor": { "AE": null, "SA": null },
        "conditions": "[PLACEHOLDER] Inclusions, limits and conditions confirmed in your quotation."
      },
      {
        "tier": "standard",
        "title": "Standard",
        "body": "[PLACEHOLDER] Regular support for a growing catalogue.",
        "items": ["[PLACEHOLDER] Listing creation and optimisation", "[PLACEHOLDER] SEO content", "[PLACEHOLDER] Catalogue management", "[PLACEHOLDER] Amazon and/or Noon"],
        "monthlyPriceMinor": { "AE": null, "SA": null },
        "conditions": "[PLACEHOLDER] Inclusions, limits and conditions confirmed in your quotation."
      },
      {
        "tier": "premium",
        "title": "Premium",
        "body": "[PLACEHOLDER] Wider store operations support.",
        "items": ["[PLACEHOLDER] Everything in Standard", "[PLACEHOLDER] Store operations", "[PLACEHOLDER] Customer and order support", "[PLACEHOLDER] Regular reporting"],
        "monthlyPriceMinor": { "AE": null, "SA": null },
        "conditions": "[PLACEHOLDER] Inclusions, limits and conditions confirmed in your quotation."
      }
    ]
  },
  "amazonPl": {
    "title": "Build your own brand on Amazon",
    "intro": "We support private label projects from research to launch preparation. The scope is agreed with you and confirmed in your quotation.",
    "metaTitle": "Amazon private label support | BinShahid Nexus",
    "metaDescription": "Amazon private label support: product research, supplier coordination, brand positioning, listing content, packaging coordination and launch preparation as agreed.",
    "highlightsTitle": "How we support your project",
    "highlights": [
      {
        "title": "Product research",
        "body": "Explore product ideas and categories with our team."
      },
      {
        "title": "Supplier coordination",
        "body": "Coordinate with suppliers on samples and production."
      },
      {
        "title": "Brand positioning",
        "body": "Shape how your brand is presented to customers."
      },
      {
        "title": "Listing content",
        "body": "Titles, bullet points, descriptions and images briefs."
      },
      {
        "title": "Packaging coordination",
        "body": "Coordinate packaging and labels with your supplier."
      },
      {
        "title": "Launch preparation",
        "body": "Prepare listings and stock for launch, as agreed."
      }
    ],
    "processTitle": "Project stages",
    "processSteps": [
      {
        "title": "Discovery",
        "body": "Your idea, target market and budget range."
      },
      {
        "title": "Proposal",
        "body": "We agree scope and send a quotation."
      },
      {
        "title": "Development",
        "body": "Research, suppliers, branding and content."
      },
      {
        "title": "Launch preparation",
        "body": "Listings and stock readied for Amazon."
      }
    ]
  },
  "noonPl": {
    "title": "Present your brand on Noon with confidence",
    "intro": "Get help preparing your brand and listings for Noon, from catalogue content to packaging and label coordination.",
    "metaTitle": "Noon private label and brand support | BinShahid Nexus",
    "metaDescription": "Noon private label and brand support: listing preparation, brand presentation, catalogue content, packaging and label coordination, and guidance on Noon brand requirements.",
    "highlightsTitle": "How we support your brand",
    "highlights": [
      {
        "title": "Listing preparation",
        "body": "Prepare product listings for the Noon marketplace."
      },
      {
        "title": "Brand presentation",
        "body": "Consistent brand content across your catalogue."
      },
      {
        "title": "Catalogue content",
        "body": "Titles, attributes and descriptions for each product."
      },
      {
        "title": "Packaging and labels",
        "body": "Coordinate packaging and label details with suppliers."
      },
      {
        "title": "Brand requirement guidance",
        "body": "Guidance on Noon brand requirements you'll need to meet."
      }
    ],
    "processTitle": "Project stages",
    "processSteps": [
      {
        "title": "Discovery",
        "body": "Your brand, products and target market."
      },
      {
        "title": "Proposal",
        "body": "We agree the scope and send a quotation."
      },
      {
        "title": "Preparation",
        "body": "Content, brand presentation and packaging coordination."
      },
      {
        "title": "Ready for Noon",
        "body": "Listings prepared for submission, as agreed."
      }
    ]
  }
};

export const SEED_PAGES: Record<PageKey, Record<string, unknown>> = {
  "about": {
    "title": "A B2B trading company focused on the UAE and KSA",
    "intro": "[PLACEHOLDER] Company profile to be supplied by BinShahid Nexus. Introduce the company, its history and the businesses it serves.",
    "profileHtml": "<p>[PLACEHOLDER] Paragraph about who BinShahid Nexus is and what it does.</p><p>[PLACEHOLDER] Paragraph about the customers and markets it serves in the UAE and KSA.</p>",
    "founderName": "[PLACEHOLDER] Founder name",
    "founderRole": "[PLACEHOLDER] Founder & Managing Director",
    "founderBioHtml": "<p>[PLACEHOLDER] Founder introduction and background to be supplied by the client.</p>",
    "capabilities": [
      "Wholesale supply of catalogue products for the UAE and KSA",
      "Preparation of eligible products for Amazon FBA and Noon FBN",
      "Product and supplier sourcing in China, with logistics to the UAE or KSA",
      "Third-party logistics: warehousing, receiving, labelling, pick and pack",
      "Virtual assistant support for Amazon and Noon stores",
      "Private label support for Amazon and Noon sellers"
    ]
  },
  "terms": {
    "title": "Terms of Use",
    "bodyHtml": "<p>[PLACEHOLDER] Terms of use to be supplied and approved by BinShahid Nexus's legal adviser.</p>",
    "draft": true
  },
  "privacy": {
    "title": "Privacy Policy",
    "bodyHtml": "<p>[PLACEHOLDER] Privacy policy to be supplied. It must cover what we collect through forms and chat, why, how long we keep it (Q-09) and how to contact us.</p>",
    "draft": true
  },
  "cookies": {
    "title": "Cookie Policy",
    "bodyHtml": "<p>[PLACEHOLDER] Cookie policy to be supplied. Essential cookies: market selection and cookie consent. Analytics cookies load only with consent.</p>",
    "draft": true
  },
  "payment-refund": {
    "title": "Payment & Refund Terms",
    "bodyHtml": "<p>[PLACEHOLDER] Payment and refund terms to be supplied. Online payments are only for approved quotations and invoices, processed by our payment provider.</p>",
    "draft": true
  }
};

export const LEGAL_KEYS: LegalPageKey[] = ["terms", "privacy", "cookies", "payment-refund"];
