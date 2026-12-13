import type { Metadata } from "next";
import BreadcrumbJsonLd from "@/components/seo/BreadcrumbJsonLd";
import FaqJsonLd from "@/components/seo/FaqJsonLd";
import GardenRoot from "@/components/garden/GardenRoot";
import PricingGardenPage from "@/components/pricing-garden/PricingGardenPage";
import { pageMetadata } from "@/lib/metadata";
import { PRICING_FAQ, PRICING_PATH, formatPrice, fromPrice, getPlan } from "@/lib/marketing/pricing";
import { buildBreadcrumbs } from "@/lib/seo";

const DESCRIPTION = `MudKitchen pricing for microschools: Starter for admissions at ${formatPrice(fromPrice(getPlan("starter")))} a month, Plus with every feature from ${formatPrice(fromPrice(getPlan("plus")))} a month, Premium from ${formatPrice(fromPrice(getPlan("premium")))}. Month to month, no cut of tuition.`;

export const metadata: Metadata = pageMetadata({
  title: "Pricing: simple, month to month",
  description: DESCRIPTION,
  path: PRICING_PATH,
});

const BREADCRUMBS = buildBreadcrumbs({ name: "Pricing", path: PRICING_PATH });

export default function PricingRoute() {
  return (
    <GardenRoot>
      <BreadcrumbJsonLd items={BREADCRUMBS} />
      <FaqJsonLd faqs={PRICING_FAQ} />
      <PricingGardenPage />
    </GardenRoot>
  );
}
