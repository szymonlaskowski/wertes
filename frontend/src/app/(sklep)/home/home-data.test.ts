import { expect, test } from "bun:test";
import type { ProductSummary } from "@/lib/store-api";
import { takeNotShownYet } from "./home-data";

function product(id: number): ProductSummary {
  return {
    id,
    name: `Produkt ${id}`,
    slug: `produkt-${id}`,
    permalink: `https://x/produkt/produkt-${id}/`,
    type: "simple",
    sku: `P${id}`,
    price_html: "",
    prices: { price_range: null },
    is_in_stock: true,
    low_stock_remaining: null,
    images: [],
  };
}

function ids(products: ProductSummary[]) {
  return products.map((summary) => summary.id);
}

test("a shelf skips products shown above and repeats within itself, and stops at four", () => {
  const shelf = takeNotShownYet([product(1), product(2), product(2), product(3), product(4), product(5), product(6)], [
    product(1),
  ]);

  expect(ids(shelf)).toEqual([2, 3, 4, 5]);
});
