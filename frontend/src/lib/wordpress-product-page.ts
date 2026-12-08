import { cacheLife } from "next/cache";
import {
  parseDocuments,
  parseLinkedVariants,
  parseNextDelivery,
  parsePackagingFacts,
  parseProductProperties,
  parseRatedNorms,
  parseResponsibleParties,
  parseSizeChartImage,
  parseVariantExtras,
} from "./product-page-extras";
import { parseQuantityDiscountTiers } from "./quantity-discounts";
import { parseStatedSaleUnit } from "./sale-unit";
import { getFromWordpress } from "./store-api";

const HOSTING_BOT_CHECK_STATUS = 202;

export async function readWordpressProductPage(productPermalink: string) {
  "use cache: remote";

  const path = new URL(productPermalink).pathname;
  const page = await fetchProductPageHtml(path);
  if (page === null) {
    cacheLife("minutes");
    return parseProductPage("");
  }
  if (page.isHostingBotCheck) {
    cacheLife("minutes");
  } else {
    cacheLife("default");
  }
  return parseProductPage(page.html);
}

async function fetchProductPageHtml(path: string) {
  try {
    const response = await getFromWordpress(path);
    if (!response.ok) {
      console.error(`Showing ${path} without WordPress page extras, it responded with ${response.status}`);
      return null;
    }
    const isHostingBotCheck = response.status === HOSTING_BOT_CHECK_STATUS;
    return { html: await response.text(), isHostingBotCheck };
  } catch (error) {
    console.error(`Showing ${path} without WordPress page extras`, error);
    return null;
  }
}

function parseProductPage(productPageHtml: string) {
  return {
    quantityDiscountTiers: parseQuantityDiscountTiers(productPageHtml),
    statedSaleUnit: parseStatedSaleUnit(productPageHtml),
    packagingFacts: parsePackagingFacts(productPageHtml),
    variantExtras: parseVariantExtras(productPageHtml),
    nextDelivery: parseNextDelivery(productPageHtml),
    documents: parseDocuments(productPageHtml),
    responsibleParties: parseResponsibleParties(productPageHtml),
    sizeChartImage: parseSizeChartImage(productPageHtml),
    linkedVariants: parseLinkedVariants(productPageHtml),
    ratedNorms: parseRatedNorms(productPageHtml),
    productProperties: parseProductProperties(productPageHtml),
  };
}

export type WordpressProductPage = Awaited<ReturnType<typeof readWordpressProductPage>>;
