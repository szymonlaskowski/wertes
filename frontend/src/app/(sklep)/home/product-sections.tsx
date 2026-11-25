import Link from "next/link";
import { ProductTile } from "@/components/product-tile";
import { toLocalPath } from "@/lib/catalog-paths";
import type { Category, ProductSummary } from "@/lib/store-api";

export function MostChosen({ products }: { products: ProductSummary[] }) {
  return (
    <section aria-labelledby="najczesciej" className="page-width pb-10 md:pt-10 md:pb-0">
      <h2 id="najczesciej" className="text-title reveal">
        Najczęściej wybierane w&nbsp;każdym dziale
      </h2>
      <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-4 *:reveal">
        {products.map((product) => (
          <ProductTile key={product.id} product={product} />
        ))}
      </ul>
    </section>
  );
}

export function NewArrivals({ products }: { products: ProductSummary[] }) {
  return <HomeShelf id="nowosci" title="Nowości" products={products} />;
}

export function OnSale({ products }: { products: ProductSummary[] }) {
  return <HomeShelf id="promocje" title="Promocje" products={products} />;
}

function HomeShelf({ id, title, products }: { id: string; title: string; products: ProductSummary[] }) {
  if (products.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby={id} className="page-width pt-10">
      <h2 id={id} className="text-title reveal">
        {title}
      </h2>
      <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-4 *:reveal">
        {products.map((product) => (
          <ProductTile key={product.id} product={product} />
        ))}
      </ul>
    </section>
  );
}

export function OwnBrand({ brand, products }: { brand: Category; products: ProductSummary[] }) {
  return (
    <section id="wertes-safe" aria-labelledby="wertes-safe-naglowek" className="on-accent">
      <div className="page-width grid gap-x-3 gap-y-5 py-10 lg:grid-cols-4">
        <h2 id="wertes-safe-naglowek" className="text-title reveal md:text-display lg:col-span-4">
          Wertes Safe+
        </h2>
        <div className="reveal">
          <p>Nasza marka: rękawice i&nbsp;fartuchy ze skóry bydlęcej i&nbsp;koziej, z&nbsp;normami nadrukowanymi na&nbsp;wyrobie.</p>
          <Link href={toLocalPath(brand.permalink)} className="mt-3 inline-block font-semibold link-line">
            Wszystkie produkty Wertes Safe+
          </Link>
        </div>
        <ul className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3 lg:col-span-3 *:reveal">
          {products.map((product) => (
            <ProductTile key={product.id} product={product} />
          ))}
        </ul>
      </div>
    </section>
  );
}
