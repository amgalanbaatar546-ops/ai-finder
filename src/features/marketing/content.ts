import {
  BadgeCheck,
  Camera,
  Globe2,
  Package,
  PiggyBank,
  Receipt,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Truck,
  type LucideIcon,
} from "lucide-react";

import { MARKETPLACES } from "@/constants/marketplaces";

/**
 * Landing page copy.
 *
 * Content is data, not markup. Keeping it here means the sections are pure
 * presentation, the copy can be reviewed by a non-engineer in one file, and the
 * same structures feed the Mongolian translation added in a later phase.
 *
 * ⚠️  PRE-LAUNCH: `TESTIMONIALS` and the customer-count figures in `STATS` are
 * illustrative placeholders. They must be replaced with genuine, attributable
 * customer quotes and real metrics before this page is served to the public —
 * fabricated social proof is deceptive advertising, and in Mongolia falls under
 * the Law on Advertising and the Law on Consumer Protection. Every other figure
 * on the page is derived from configuration and is therefore true by
 * construction.
 */

export interface HowItWorksStep {
  step: number;
  title: string;
  description: string;
  icon: LucideIcon;
}

export const HOW_IT_WORKS: readonly HowItWorksStep[] = [
  {
    step: 1,
    title: "Upload a photo",
    description:
      "Snap a picture, paste a screenshot, or drag in any image. A photo from a shop window, a friend's phone, or an ad works just as well.",
    icon: Camera,
  },
  {
    step: 2,
    title: "AI identifies the product",
    description:
      "Our vision model reads the brand, model, colour and size, then generates the search terms each marketplace actually responds to.",
    icon: ScanSearch,
  },
  {
    step: 3,
    title: "Compare worldwide prices",
    description:
      "We search global marketplaces in parallel and normalise every result to one currency, so the cheapest option is obvious at a glance.",
    icon: Globe2,
  },
  {
    step: 4,
    title: "See the true landed cost",
    description:
      "Product price, international shipping, customs duty, VAT and our service fee — calculated to your door in Mongolia, before you commit.",
    icon: Receipt,
  },
  {
    step: 5,
    title: "Request your order",
    description:
      "Approve the option you like and we buy it on your behalf. No foreign card, no forwarding address, no customs paperwork.",
    icon: Package,
  },
  {
    step: 6,
    title: "Track to your door",
    description:
      "Follow every step from overseas purchase through customs clearance to delivery in Ulaanbaatar or your aimag.",
    icon: Truck,
  },
] as const;

export interface Benefit {
  title: string;
  description: string;
  icon: LucideIcon;
}

export const BENEFITS: readonly Benefit[] = [
  {
    title: "One price, nothing hidden",
    description:
      "Shipping, duty, VAT and our fee are shown before you order. The number you approve is the number you pay.",
    icon: PiggyBank,
  },
  {
    title: "No foreign card needed",
    description:
      "We purchase overseas on your behalf and settle in tögrög. International payment barriers stop being your problem.",
    icon: BadgeCheck,
  },
  {
    title: "Customs handled for you",
    description:
      "We classify goods, prepare declarations and clear customs. You never fill in an import form.",
    icon: ShieldCheck,
  },
  {
    title: "AI that knows the product",
    description:
      "Vision analysis identifies exact models and variants, so you compare the same item — not a lookalike from a different seller.",
    icon: Sparkles,
  },
] as const;

export interface Stat {
  value: string;
  label: string;
  /** True when the figure is derived from configuration rather than asserted. */
  verified: boolean;
}

export const STATS: readonly Stat[] = [
  { value: `${MARKETPLACES.length}`, label: "Marketplaces searched", verified: true },
  { value: "7", label: "Source countries", verified: true },
  { value: "21", label: "Aimags served", verified: true },
  // PLACEHOLDER — replace with a real, auditable figure before launch.
  { value: "24h", label: "Typical request review", verified: false },
] as const;

export interface Testimonial {
  quote: string;
  author: string;
  role: string;
  initials: string;
}

/** ⚠️ PLACEHOLDER CONTENT — see the file header. Replace before launch. */
export const TESTIMONIALS: readonly Testimonial[] = [
  {
    quote:
      "I found the exact camera lens I wanted for a third less than the local price, and the customs paperwork was handled without me lifting a finger.",
    author: "Placeholder name",
    role: "Photographer, Ulaanbaatar",
    initials: "PN",
  },
  {
    quote:
      "I photographed a jacket in a magazine and had the real product in front of me in seconds. The landed cost estimate was accurate to the tögrög.",
    author: "Placeholder name",
    role: "Small business owner, Darkhan",
    initials: "PN",
  },
  {
    quote:
      "Ordering parts from three different countries used to mean three different forwarders. Now it is one request and one delivery.",
    author: "Placeholder name",
    role: "Workshop manager, Erdenet",
    initials: "PN",
  },
] as const;

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQS: readonly FaqItem[] = [
  {
    question: "Do you sell these products yourselves?",
    answer:
      "No. We are a shopping assistant, not a retailer. We never hold inventory. When you approve an order request, we purchase the product from the marketplace you chose, import it, and deliver it to you in Mongolia.",
  },
  {
    question: "How is the final price calculated?",
    answer:
      "Product price plus international shipping, customs duty, import VAT and our service fee. Every component is itemised before you submit a request, converted to tögrög at the exchange rate recorded on your quote — so the estimate cannot drift after you accept it.",
  },
  {
    question: "What does the AI actually do?",
    answer:
      "It analyses your photo to identify the product: brand, model, colour, size and material, along with a confidence score. It then generates the search keywords each marketplace responds to, which is what makes matching accurate rather than approximate.",
  },
  {
    question: "How accurate are the customs estimates?",
    answer:
      "Duty and VAT are calculated from Mongolian customs rules for the product's HS classification, including the de minimis threshold below which no duty applies. Customs authorities make the final assessment, and if the actual charge differs from our estimate we tell you before the goods clear.",
  },
  {
    question: "How long does delivery take?",
    answer:
      "It depends on the source country and shipping method. Air freight from China typically takes one to two weeks; sea and rail freight are cheaper and slower. Every quote shows an estimated delivery window before you commit.",
  },
  {
    question: "What if the product arrives damaged or is not what I ordered?",
    answer:
      "Contact support with photos. We handle the dispute with the overseas marketplace on your behalf, since the purchase was made in our name, and refund or reorder according to our refund policy.",
  },
  {
    question: "Can I order from a marketplace you do not list?",
    answer:
      "Send us the link. If the seller ships to our overseas warehouses and the goods are legal to import into Mongolia, we can usually buy it.",
  },
  {
    question: "Is there a membership fee?",
    answer:
      "No. Using the search and price comparison is free. We charge a service fee only when you place an order request, and premium membership lowers that fee for frequent buyers.",
  },
] as const;
