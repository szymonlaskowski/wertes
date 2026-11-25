"use server";

import { type } from "arktype";
import { ProductTile } from "@/components/product-tile";
import { readCategoryViewFromQuery, toProductFilters } from "@/lib/category-filters";
import { listCategories, listProductsInCategory } from "@/lib/store-api";

const MAX_PAGE = 500;

const productsRequest = type({
  categoryId: "number.integer > 0",
  viewQuery: "string <= 2000",
  page: `1 < number.integer <= ${MAX_PAGE}`,
});

export async function loadMoreProducts(untrustedRequest: unknown) {
  const request = productsRequest.assert(untrustedRequest);
  const categories = await listCategories();
  const categoryExists = categories.some((category) => category.id === request.categoryId);
  if (!categoryExists) {
    throw new Error(`Category ${request.categoryId} does not exist`);
  }

  const view = readCategoryViewFromQuery(request.viewQuery);
  const { products } = await listProductsInCategory(request.categoryId, toProductFilters(view), view.sort.sort, request.page);
  return products.map((product) => <ProductTile key={product.id} product={product} />);
}
