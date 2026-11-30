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
  const response = await getFromWordpress(path);
  if (!response.ok) {
    throw new Error(`WordPress ${path} responded with ${response.status}`);
  }
  const isHostingBotCheck = response.status === HOSTING_BOT_CHECK_STATUS;
  if (isHostingBotCheck) {
    cacheLife("minutes");
  } else {
    cacheLife("default");
  }
  const productPageHtml = await response.text();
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
