import { listLatestArticles } from "@/lib/articles";
import { BRANDS_SLUG, findBySlug, listBrands, listDepartments, OWN_BRAND_SLUG } from "@/lib/catalog";
import {
  type Category,
  countProducts,
  listBestsellersInStock,
  listCategories,
  listNewestInStock,
  listOnSaleInStock,
  type ProductSummary,
} from "@/lib/store-api";
import { zones } from "./worker-departments";

const LATEST_ARTICLES = 4;
const OWN_BRAND_PRODUCTS = 3;
const SHELF_PRODUCTS = 4;
const SHELF_PRODUCTS_WITH_SPARES = SHELF_PRODUCTS * 3;
const FOOTWEAR_SLUG = "buty-ochronne-i-robocze";

export async function loadHomeData() {
  const categories = await listCategories();
  const zoneCategories = zones.map((zone) => findBySlug(categories, zone.slug));
  const ownBrand = findBySlug(categories, OWN_BRAND_SLUG);
  const brands = listBrands(categories);

  const [totalProducts, articles, ownBrandProducts, mostChosen, newArrivals, onSale] = await Promise.all([
    countProducts(),
    listLatestArticles(LATEST_ARTICLES),
    listBestsellersInStock(ownBrand.id, OWN_BRAND_PRODUCTS),
    listTopProductOfEach(zoneCategories),
    listNewestInStock(SHELF_PRODUCTS_WITH_SPARES),
    listOnSaleInStock(SHELF_PRODUCTS_WITH_SPARES),
  ]);
  const shownAbove = [...mostChosen, ...ownBrandProducts];
  const onSaleNotShownAbove = takeNotShownYet(onSale, shownAbove);
  const newArrivalsNotShownAbove = takeNotShownYet(newArrivals, [...shownAbove, ...onSaleNotShownAbove]);

  return {
    categories,
    zoneCategories,
    ownBrand,
    brands,
    allBrands: findBySlug(categories, BRANDS_SLUG),
    footwear: findBySlug(categories, FOOTWEAR_SLUG),
    otherDepartments: listOtherDepartments(categories, zoneCategories),
    totalProducts,
    articles,
    ownBrandProducts,
    mostChosen,
    newArrivals: newArrivalsNotShownAbove,
    onSale: onSaleNotShownAbove,
  };
}

export type HomeData = Awaited<ReturnType<typeof loadHomeData>>;

export function takeNotShownYet(products: ProductSummary[], shownAbove: ProductSummary[]) {
  const shownProductIds = new Set(shownAbove.map((product) => product.id));
  const notShownYet: ProductSummary[] = [];
  for (const product of products) {
    const isFull = notShownYet.length === SHELF_PRODUCTS;
    if (isFull) {
      break;
    }
    if (!shownProductIds.has(product.id)) {
      notShownYet.push(product);
      shownProductIds.add(product.id);
    }
  }
  return notShownYet;
}

async function listTopProductOfEach(departments: Category[]) {
  const topProducts = await Promise.all(departments.map((department) => listBestsellersInStock(department.id, 1)));
  return topProducts.flat();
}

function listOtherDepartments(categories: Category[], zoneCategories: Category[]) {
  const others = listDepartments(categories).filter(
    (department) => department.count > 0 && !zoneCategories.includes(department),
  );
  return others.sort((first, second) => second.count - first.count);
}
