"use server";

import { type } from "arktype";
import { toLocalPathWithVariant } from "@/lib/catalog-paths";
import { MAX_QUERY_LENGTH, MIN_SUGGESTION_QUERY_LENGTH } from "@/lib/search-suggestions";
import { findProductBySku, type ProductSummary, searchProducts } from "@/lib/store-api";

const PRODUCT_SUGGESTIONS = 5;
const NO_FILTERS = { attributes: [], inStockOnly: false, price: { fromZloty: null, toZloty: null } };

const suggestionQuery = type("string")
  .pipe((text) => text.trim())
  .to(`${MIN_SUGGESTION_QUERY_LENGTH} <= string <= ${MAX_QUERY_LENGTH}`);

export async function suggestProducts(untrustedQuery: string) {
  const query = suggestionQuery.assert(untrustedQuery);
  const [exactSkuMatch, { products, total }] = await Promise.all([
    findProductBySku(query),
    searchProducts(query, undefined, NO_FILTERS, 1),
  ]);

  let matchingProducts = products;
  let matchingTotal = total;
  if (exactSkuMatch !== null) {
    const isSkuMatchListed = products.some((product) => product.id === exactSkuMatch.id);
    if (!isSkuMatchListed) {
      matchingProducts = [exactSkuMatch, ...products];
      matchingTotal = total + 1;
    }
  }
  const suggestions = matchingProducts.slice(0, PRODUCT_SUGGESTIONS).map(productSuggestion);
  return { query, total: matchingTotal, products: suggestions };
}

function productSuggestion(product: ProductSummary) {
  return {
    id: product.id,
    name: product.name,
    sku: product.sku,
    priceHtml: product.price_html,
    image: product.images.at(0),
    path: toLocalPathWithVariant(product.permalink),
  };
}
