import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { articlePath, listArticles } from "@/lib/articles";
import { toLocalPath } from "@/lib/catalog-paths";
import { siteUrl } from "@/lib/site-url";
import { countProducts, listCategories, listProductPermalinks, PRODUCT_LINKS_PER_PAGE } from "@/lib/store-api";
import { CONTENT_PAGE_SLUGS } from "@/lib/wordpress-pages";

const SHOP_PAGES_SITEMAP_ID = "sklep";
const PRODUCT_SITEMAP_PREFIX = "produkty-";
const PRODUCT_PAGES_PER_SITEMAP = 10;
const PRODUCTS_PER_SITEMAP = PRODUCT_LINKS_PER_PAGE * PRODUCT_PAGES_PER_SITEMAP;
const ALL_ARTICLES = 100;

const FIXED_PATHS = ["/", "/o-nas/", "/kontakt/", "/wiedza/", "/tabele-rozmiarow/"];

export async function generateSitemaps() {
  const productSitemapCount = Math.ceil((await countProducts()) / PRODUCTS_PER_SITEMAP);
  const sitemapIds = [{ id: SHOP_PAGES_SITEMAP_ID }];
  for (let sitemapNumber = 1; sitemapNumber <= productSitemapCount; sitemapNumber++) {
    sitemapIds.push({ id: `${PRODUCT_SITEMAP_PREFIX}${sitemapNumber}` });
  }
  return sitemapIds;
}

export default async function sitemap(props: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  const id = await props.id;
  if (id === SHOP_PAGES_SITEMAP_ID) {
    return shopPageEntries();
  }
  await connection();
  const sitemapNumber = Number(id.replace(PRODUCT_SITEMAP_PREFIX, ""));
  return productEntries(sitemapNumber);
}

async function shopPageEntries() {
  const [categories, { articles }] = await Promise.all([listCategories(), listArticles(1, ALL_ARTICLES)]);
  const contentPaths = CONTENT_PAGE_SLUGS.map((slug) => `/${slug}/`);
  const categoryPaths = categories.map((category) => toLocalPath(category.permalink));
  const articlePaths = articles.map((article) => articlePath(article));
  const paths = [...FIXED_PATHS, ...contentPaths, ...categoryPaths, ...articlePaths];
  return paths.map((path) => ({ url: `${siteUrl}${path}` }));
}

async function productEntries(sitemapNumber: number) {
  const firstPage = (sitemapNumber - 1) * PRODUCT_PAGES_PER_SITEMAP + 1;
  const entries: MetadataRoute.Sitemap = [];
  for (let page = firstPage; page < firstPage + PRODUCT_PAGES_PER_SITEMAP; page++) {
    const products = await listProductPermalinks(page);
    for (const product of products) {
      entries.push({ url: `${siteUrl}${toLocalPath(product.permalink)}` });
    }
    const isLastProductPage = products.length < PRODUCT_LINKS_PER_PAGE;
    if (isLastProductPage) {
      break;
    }
  }
  return entries;
}
