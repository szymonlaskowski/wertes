import { expect, test } from "bun:test";
import type { Product } from "@/lib/store-api";
import { offerFor } from "./product-structured-data";

function productPriced(price: string, priceRange: Product["prices"]["price_range"]): Product {
  return {
    id: 1,
    name: "Rękawice",
    slug: "rekawice",
    permalink: "https://x/produkt/rekawice/",
    type: "variable",
    sku: "R",
    price_html: "",
    is_in_stock: true,
    low_stock_remaining: null,
    images: [],
    description: "",
    prices: { price, price_range: priceRange, currency_code: "PLN", currency_minor_unit: 2 },
    categories: [],
    attributes: [],
    variations: [],
  };
}

test("a simple product offers its own price", () => {
  const offer = offerFor(productPriced("1299", null));

  expect(offer).toMatchObject({ "@type": "Offer", price: "12.99" });
});

test("a variable product offers its variant price range instead of its zero price", () => {
  const offer = offerFor(productPriced("0", { min_amount: "999", max_amount: "2450" }));

  expect(offer).toMatchObject({ "@type": "AggregateOffer", lowPrice: "9.99", highPrice: "24.50" });
});
