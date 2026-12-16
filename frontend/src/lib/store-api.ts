import { type } from "arktype";
import { cacheLife } from "next/cache";
import { decodeHtmlEntities } from "./html-entities";
import { type PriceRange, repairZeroVariablePrice, withPolishAmounts } from "./price-html";

const PRODUCTS_PER_PAGE = 24;
const PRODUCT_SUMMARY_FIELDS = "id,name,slug,permalink,type,sku,price_html,prices,is_in_stock,low_stock_remaining,images";

const textWithEntities = type("string").pipe(decodeHtmlEntities);

const image = type({ src: "string", alt: "string" });

const listedCategory = type({
  id: "number",
  name: textWithEntities,
  slug: "string",
  parent: "number",
  permalink: "string",
});
export type Category = typeof listedCategory.infer & { count: number };

const priceRange = type({ min_amount: "string", max_amount: "string" }).or("null");

function withShownPriceHtml<Fields extends { price_html: string; prices: { price_range: PriceRange } }>(fields: Fields) {
  const repairedPriceHtml = repairZeroVariablePrice(fields.price_html, fields.prices.price_range);
  return { ...fields, price_html: withPolishAmounts(repairedPriceHtml) };
}

const productSummaryFields = type({
  id: "number",
  name: textWithEntities,
  slug: "string",
  permalink: "string",
  type: "string",
  sku: "string",
  price_html: "string",
  prices: { price_range: priceRange },
  is_in_stock: "boolean",
  low_stock_remaining: "number | null",
  images: image.array(),
});

const productSummary = productSummaryFields.pipe((summary) => withShownPriceHtml(summary));
export type ProductSummary = typeof productSummary.infer;

const productFields = productSummaryFields.merge({
  description: "string",
  prices: {
    price: "string",
    price_range: priceRange,
    currency_code: "string",
    currency_minor_unit: "number",
  },
  categories: type({ id: "number" }).array(),
  attributes: type({
    name: textWithEntities,
    taxonomy: "string | null",
    has_variations: "boolean",
    terms: type({ name: textWithEntities, slug: "string" }).array(),
  }).array(),
  variations: type({
    id: "number",
    attributes: type({ name: textWithEntities, value: "string | null" }).array(),
  }).array(),
});

const product = productFields.pipe((fields) => withShownPriceHtml(fields));
export type Product = typeof product.infer;

const categoryDescription = type({ description: "string" });

export async function getCategoryDescription(categoryId: number) {
  "use cache: remote";
  cacheLife("default");

  const response = await getFromStoreApi(`/products/categories/${categoryId}?_fields=description`);
  return categoryDescription.assert(await response.json()).description;
}

export async function listCategories() {
  "use cache: remote";
  cacheLife("default");

  const fields = "id,name,slug,parent,permalink";
  const response = await getFromStoreApi(`/products/categories?_fields=${fields}`);
  const categories = listedCategory.array().assert(await response.json());
  const productCounts = await countVisibleProductsPerCategory();
  return categories.map((categoryWithoutCount): Category => ({
    ...categoryWithoutCount,
    count: productCounts.get(categoryWithoutCount.id) ?? 0,
  }));
}

const categoryProductCounts = type({
  taxonomy_counts: type({ term: "number", count: "number" }).array(),
});

async function countVisibleProductsPerCategory() {
  const response = await getFromStoreApi("/products/collection-data?calculate_taxonomy_counts%5B%5D=product_cat");
  const { taxonomy_counts } = categoryProductCounts.assert(await response.json());
  const countsByCategoryId = new Map<number, number>();
  for (const { term, count } of taxonomy_counts) {
    countsByCategoryId.set(term, count);
  }
  return countsByCategoryId;
}

export type ProductSort = { orderby: "popularity" | "date" | "price"; order: "asc" | "desc" };
export type AttributeFilter = { taxonomy: string; slugs: string[] };
export type ProductFilters = {
  attributes: AttributeFilter[];
  inStockOnly: boolean;
  price: { fromZloty: number | null; toZloty: number | null };
};

const GROSZE_PER_ZLOTY = 100;

function appendProductFilters(params: URLSearchParams, filters: ProductFilters) {
  filters.attributes.forEach((filter, index) => {
    params.append(`attributes[${index}][attribute]`, filter.taxonomy);
    params.append(`attributes[${index}][operator]`, "in");
    for (const slug of filter.slugs) {
      params.append(`attributes[${index}][slug][]`, slug);
    }
  });
  params.set("attribute_relation", "and");
  if (filters.price.fromZloty !== null) {
    params.set("min_price", String(filters.price.fromZloty * GROSZE_PER_ZLOTY));
  }
  if (filters.price.toZloty !== null) {
    params.set("max_price", String(filters.price.toZloty * GROSZE_PER_ZLOTY));
  }
  if (filters.inStockOnly) {
    params.set("stock_status", "instock");
  }
}

export async function listProductsInCategory(categoryId: number, filters: ProductFilters, sort: ProductSort, page: number) {
  "use cache: remote";
  cacheLife("default");

  const params = new URLSearchParams({
    category: String(categoryId),
    orderby: sort.orderby,
    order: sort.order,
    page: String(page),
    per_page: String(PRODUCTS_PER_PAGE),
    _fields: PRODUCT_SUMMARY_FIELDS,
  });
  appendProductFilters(params, filters);

  const response = await getFromStoreApi(`/products?${params}`);
  const products = productSummary.array().assert(await response.json());
  const total = Number(response.headers.get("X-WP-Total"));
  return { products, total, perPage: PRODUCTS_PER_PAGE };
}

const attributeCounts = type({
  attribute_counts: type({ term: "number", count: "number" }).array(),
});
export type AttributeTermCount = (typeof attributeCounts.infer)["attribute_counts"][number];

export async function countAttributeTermsInCategory(categoryId: number, taxonomies: string[]) {
  "use cache: remote";
  cacheLife("default");

  return countAttributeTerms(new URLSearchParams({ category: String(categoryId) }), taxonomies);
}

export async function countAttributeTermsInSearch(query: string, taxonomies: string[]) {
  "use cache: remote";
  cacheLife("default");

  return countAttributeTerms(new URLSearchParams({ search: query }), taxonomies);
}

async function countAttributeTerms(params: URLSearchParams, taxonomies: string[]) {
  taxonomies.forEach((taxonomy, index) => {
    params.append(`calculate_attribute_counts[${index}][taxonomy]`, taxonomy);
    params.append(`calculate_attribute_counts[${index}][query_type]`, "or");
  });
  const response = await getFromStoreApi(`/products/collection-data?${params}`);
  return attributeCounts.assert(await response.json()).attribute_counts;
}

const ATTRIBUTE_TERMS_PER_PAGE = 1000;
const attributeTerm = type({ id: "number", name: textWithEntities, slug: "string" });
export type AttributeTerm = typeof attributeTerm.infer;

async function listAttributes() {
  "use cache";
  cacheLife("default");

  const response = await getFromStoreApi("/products/attributes");
  return type({ id: "number", taxonomy: "string" })
    .array()
    .assert(await response.json());
}

export async function listAttributeTerms(taxonomy: string) {
  "use cache: remote";
  cacheLife("default");

  const attributes = await listAttributes();
  const attribute = attributes.find((candidate) => candidate.taxonomy === taxonomy);
  if (!attribute) {
    throw new Error(`Attribute ${taxonomy} is missing in the Store API`);
  }

  const terms: AttributeTerm[] = [];
  for (let page = 1; ; page++) {
    const response = await getFromStoreApi(
      `/products/attributes/${attribute.id}/terms?per_page=${ATTRIBUTE_TERMS_PER_PAGE}&page=${page}`,
    );
    const pageTerms = attributeTerm.array().assert(await response.json());
    terms.push(...pageTerms);
    const isLastPage = pageTerms.length < ATTRIBUTE_TERMS_PER_PAGE;
    if (isLastPage) {
      return terms;
    }
  }
}

export async function listBestsellersInStock(categoryId: number, count: number) {
  "use cache";
  cacheLife("default");

  const response = await getFromStoreApi(
    `/products?category=${categoryId}&orderby=popularity&stock_status=instock&per_page=${count}&_fields=${PRODUCT_SUMMARY_FIELDS}`,
  );
  return productSummary.array().assert(await response.json());
}

export async function listNewestInStock(count: number) {
  "use cache";
  cacheLife("default");

  const response = await getFromStoreApi(
    `/products?orderby=date&order=desc&stock_status=instock&per_page=${count}&_fields=${PRODUCT_SUMMARY_FIELDS}`,
  );
  return productSummary.array().assert(await response.json());
}

export async function listOnSaleInStock(count: number) {
  "use cache";
  cacheLife("default");

  const response = await getFromStoreApi(
    `/products?on_sale=true&orderby=popularity&stock_status=instock&per_page=${count}&_fields=${PRODUCT_SUMMARY_FIELDS}`,
  );
  return productSummary.array().assert(await response.json());
}

export async function findProductBySku(sku: string) {
  "use cache: remote";
  cacheLife("default");

  const params = new URLSearchParams({ sku, _fields: PRODUCT_SUMMARY_FIELDS });
  for (const stockStatus of ["instock", "outofstock", "onbackorder"]) {
    params.append("stock_status[]", stockStatus);
  }
  const response = await getFromStoreApi(`/products?${params}`);
  const matches = productSummary.array().assert(await response.json());
  const exactMatch = matches.at(0);
  if (exactMatch === undefined) {
    return null;
  }
  return exactMatch;
}

const EAN_PATTERN = /^\d{8,14}$/;
const eanMatch = type({ sku: "string" });
const wordpressError = type({ code: "string" });
const UNKNOWN_EAN_CODE = "wertes_unknown_ean";

export async function findProductByEan(ean: string) {
  "use cache: remote";
  cacheLife("default");

  const looksLikeEan = EAN_PATTERN.test(ean);
  if (!looksLikeEan) {
    return null;
  }
  const response = await getFromWordpress(`/wp-json/wertes/v1/ean/${ean}`);
  if (!response.ok) {
    const code = await wordpressErrorCode(response);
    if (code === UNKNOWN_EAN_CODE) {
      return null;
    }
    throw new Error(`EAN lookup ${ean} responded with ${response.status} (code ${code ?? "none"})`);
  }
  const { sku } = eanMatch.assert(await response.json());
  return findProductBySku(sku);
}

export async function wordpressErrorCode(response: Response) {
  const body: unknown = await response.json().catch(() => null);
  const error = wordpressError(body);
  if (error instanceof type.errors) {
    return null;
  }
  return error.code;
}

export async function searchProducts(
  query: string,
  categoryId: number | undefined,
  filters: ProductFilters,
  page: number,
) {
  "use cache: remote";
  cacheLife("default");

  const params = new URLSearchParams({
    search: query,
    page: String(page),
    per_page: String(PRODUCTS_PER_PAGE),
    _fields: PRODUCT_SUMMARY_FIELDS,
  });
  if (categoryId !== undefined) {
    params.set("category", String(categoryId));
  }
  appendProductFilters(params, filters);
  const response = await getFromStoreApi(`/products?${params}`);
  const products = productSummary.array().assert(await response.json());
  const total = Number(response.headers.get("X-WP-Total"));
  return { products, total, perPage: PRODUCTS_PER_PAGE };
}

const searchCategoryCounts = type({
  taxonomy_counts: type({ term: "number", count: "number" }).array(),
});
export type SearchCategoryCount = (typeof searchCategoryCounts.infer)["taxonomy_counts"][number];

export async function countSearchResultsByCategory(query: string) {
  "use cache: remote";
  cacheLife("default");

  const response = await getFromStoreApi(
    `/products/collection-data?search=${encodeURIComponent(query)}&calculate_taxonomy_counts%5B%5D=product_cat`,
  );
  return searchCategoryCounts.assert(await response.json()).taxonomy_counts;
}

export async function countProducts() {
  "use cache";
  cacheLife("default");

  const response = await getFromStoreApi("/products?per_page=1&_fields=id");
  return Number(response.headers.get("X-WP-Total"));
}

export const PRODUCT_LINKS_PER_PAGE = 100;

export async function listProductPermalinks(page: number) {
  "use cache: remote";
  cacheLife("days");

  const response = await getFromStoreApi(
    `/products?per_page=${PRODUCT_LINKS_PER_PAGE}&page=${page}&orderby=id&order=asc&_fields=permalink`,
  );
  return type({ permalink: "string" }).array().assert(await response.json());
}

export async function findProductBySlug(slug: string) {
  "use cache";
  cacheLife("default");

  const response = await getFromStoreApi(`/products?slug=${encodeURIComponent(slug)}`);
  const matches = product.array().assert(await response.json());
  const productMatch = matches.find((match) => match.type !== "variation");
  if (productMatch) {
    return productMatch;
  }
  return findProductWithEncodedSlug(slug);
}

async function findProductWithEncodedSlug(slug: string) {
  const postResponse = await getFromWordpress(`/wp-json/wp/v2/product?slug=${encodeURIComponent(slug)}&_fields=id`);
  if (!postResponse.ok) {
    throw new Error(`WordPress product lookup for ${slug} responded with ${postResponse.status}`);
  }
  const posts = type({ id: "number" }).array().assert(await postResponse.json());
  const post = posts.at(0);
  if (!post) {
    return undefined;
  }
  const productResponse = await getFromStoreApi(`/products/${post.id}`);
  return product.assert(await productResponse.json());
}

const VARIATIONS_PER_PAGE = 100;
const EVERY_STOCK_STATUS = "stock_status[]=instock&stock_status[]=outofstock&stock_status[]=onbackorder";
const variationDetails = type({
  id: "number",
  sku: "string",
  price_html: "string",
  is_in_stock: "boolean",
  low_stock_remaining: "number | null",
  images: image.array(),
}).pipe((details) => ({ ...details, price_html: withPolishAmounts(details.price_html) }));
export type VariationDetails = typeof variationDetails.infer;

export async function listVariationDetails(productId: number) {
  "use cache: remote";
  cacheLife("default");

  const fields = "id,sku,price_html,is_in_stock,low_stock_remaining,images";
  const details: VariationDetails[] = [];
  for (let page = 1; ; page++) {
    const response = await getFromStoreApi(
      `/products?type=variation&parent=${productId}&${EVERY_STOCK_STATUS}&per_page=${VARIATIONS_PER_PAGE}&page=${page}&_fields=${fields}`,
    );
    details.push(...variationDetails.array().assert(await response.json()));
    const totalPages = Number(response.headers.get("X-WP-TotalPages"));
    if (page >= totalPages) {
      return details;
    }
  }
}

export async function findAnyProductPermalink() {
  "use cache";
  cacheLife("default");

  const response = await getFromStoreApi("/products?per_page=1&_fields=permalink");
  const products = type({ permalink: "string" })
    .array()
    .assert(await response.json());
  const firstProduct = products.at(0);
  if (!firstProduct) {
    throw new Error("Store API returned no products");
  }
  return firstProduct.permalink;
}

export function wordpressUrl(path: string) {
  const siteUrl = process.env.WP_URL;
  if (!siteUrl) {
    throw new Error("WP_URL is missing, copy .env.example to .env");
  }
  return `${siteUrl}${path}`;
}

const RATE_LIMIT_RETRIES = 5;
const RATE_LIMIT_WAIT_MS = 1000;
const WORDPRESS_TIMEOUT_MS = 10_000;

let previousRequest: Promise<unknown> = Promise.resolve();

async function getFromStoreApi(path: string) {
  const response = await getFromWordpress(`/wp-json/wc/store/v1${path}`);
  if (!response.ok) {
    throw new Error(`Store API ${path} responded with ${response.status}`);
  }
  return response;
}

export function getFromWordpress(path: string) {
  const afterPreviousRequest = previousRequest.catch(() => undefined);
  const request = afterPreviousRequest.then(() => fetchWithRateLimitRetry(path));
  previousRequest = request;
  return request;
}

async function fetchWithRateLimitRetry(path: string) {
  const url = wordpressUrl(path);
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, { signal: AbortSignal.timeout(WORDPRESS_TIMEOUT_MS) });
    const isRateLimited = response.status === 429;
    if (!isRateLimited) {
      return response;
    }
    const hasRetriesLeft = attempt < RATE_LIMIT_RETRIES;
    if (!hasRetriesLeft) {
      throw new Error(`WordPress ${path} is still rate limited after ${RATE_LIMIT_RETRIES} retries`);
    }
    await sleep(RATE_LIMIT_WAIT_MS);
  }
}

function sleep(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
