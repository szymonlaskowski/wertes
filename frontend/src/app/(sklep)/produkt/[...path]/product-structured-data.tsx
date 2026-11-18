import { toLocalPath } from "@/lib/catalog-paths";
import { decodeHtmlEntities } from "@/lib/html-entities";
import { siteUrl } from "@/lib/site-url";
import type { Product } from "@/lib/store-api";

const DESCRIPTION_LENGTH = 160;

export function productDescription(product: Product) {
  const textWithoutTags = product.description.replace(/<[^>]+>/g, " ");
  const text = decodeHtmlEntities(textWithoutTags).replace(/\s+/g, " ").trim();
  if (text.length <= DESCRIPTION_LENGTH) {
    return text;
  }
  const shortenedText = text.slice(0, DESCRIPTION_LENGTH - 1).trimEnd();
  return `${shortenedText}…`;
}

export function ProductStructuredData({ product, brand }: { product: Product; brand: string }) {
  const price = Number(product.prices.price) / 10 ** product.prices.currency_minor_unit;
  const availability = product.is_in_stock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock";
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku || undefined,
    description: productDescription(product),
    image: product.images.map((image) => image.src),
    brand: brand ? { "@type": "Brand", name: brand } : undefined,
    offers: {
      "@type": "Offer",
      url: `${siteUrl}${toLocalPath(product.permalink)}`,
      price: price.toFixed(2),
      priceCurrency: product.prices.currency_code,
      availability,
    },
  };
  const json = JSON.stringify(structuredData).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
