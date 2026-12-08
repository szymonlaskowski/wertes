import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/button";
import { productCountLabel } from "@/lib/catalog";
import { toLocalPath } from "@/lib/catalog-paths";
import { company } from "@/lib/company";
import { type Category, type ProductSummary, wordpressUrl } from "@/lib/store-api";

const BANNER_PHOTO = "/wp-content/uploads/2022/02/25.jpg";
const FOOTWEAR_PHOTO = "/wp-content/uploads/2022/02/11-scaled.jpg";

export function Hero({
  totalProducts,
  brandCount,
  footwear,
  ownBrandProduct,
}: {
  totalProducts: number;
  brandCount: number;
  footwear: Category;
  ownBrandProduct: ProductSummary | undefined;
}) {
  return (
    <section aria-labelledby="od-stop-do-glow" className="max-md:-order-2">
      <div className="relative flex min-h-64 items-end overflow-clip md:min-h-80">
        <Image
          src={wordpressUrl(BANNER_PHOTO)}
          alt="Pracownik w pomarańczowym kasku niesie rurę na budowie"
          fill
          preload
          sizes="100vw"
          className="object-cover motion-safe:animate-settle"
        />
        <div className="page-width relative grid gap-x-3 lg:grid-cols-4">
          <div className="bg-ink p-3 text-paper md:p-5 lg:col-span-3 xl:col-span-2">
            <h1 id="od-stop-do-glow" className="text-title md:text-display">
              <span className="block motion-safe:animate-line-up enter-delay-1">Od&nbsp;stóp</span>{" "}
              <span className="block motion-safe:animate-line-up enter-delay-2">do&nbsp;głów.</span>
            </h1>
            <p className="mt-3 max-w-md text-paper/70 motion-safe:animate-rise enter-delay-3">
              {productCountLabel(totalProducts)} od {brandCount} producentów dla ciebie i&nbsp;twojej firmy, z&nbsp;darmową
              dostawą od&nbsp;{company.freeShippingFrom}.
            </p>
            <p className="mt-4 motion-safe:animate-rise enter-delay-4">
              <Button variant="accent" onInk href="#dzialy">
                Wybierz dział
              </Button>
            </p>
          </div>
        </div>
      </div>
      <div className="page-width">
        <div className="mt-3 grid gap-3 max-md:hidden md:grid-cols-2 *:reveal">
          <FootwearTile footwear={footwear} />
          <OwnBrandTile product={ownBrandProduct} />
        </div>
        <Perks />
      </div>
    </section>
  );
}

function FootwearTile({ footwear }: { footwear: Category }) {
  return (
    <Link href={toLocalPath(footwear.permalink)} className="group relative flex min-h-29 flex-col justify-end overflow-hidden">
      <Image src={wordpressUrl(FOOTWEAR_PHOTO)} alt="" fill sizes="(min-width: 1440px) 680px, 50vw" className="zoom-on-hover object-cover" />
      <TileLabel name={footwear.name} detail={productCountLabel(footwear.count)} />
    </Link>
  );
}

function OwnBrandTile({ product }: { product: ProductSummary | undefined }) {
  const image = product?.images.at(0);

  return (
    <Link href="#wertes-safe" className="group relative flex min-h-29 flex-col justify-end overflow-hidden bg-accent">
      {image && (
        <Image
          src={image.src}
          alt=""
          width={240}
          height={240}
          className="zoom-on-hover absolute top-2 right-0 h-4/5 w-auto origin-bottom-right mix-blend-multiply"
        />
      )}
      <TileLabel name="Wertes Safe+" detail={"Nasza marka, rękawice i\u00a0fartuchy ze\u00a0skóry"} />
    </Link>
  );
}

function TileLabel({ name, detail }: { name: string; detail: string }) {
  return (
    <span className="relative max-w-2/3 self-start bg-ink px-2 py-1.5 text-paper">
      <b className="block font-medium">
        <span className="link-line">{name}</span>
      </b>
      <span className="text-small text-paper/60">{detail}</span>
    </span>
  );
}

const perks = [
  { title: "Faktura VAT", detail: "Do\u00a0każdego zamówienia, zakupy na\u00a0firmę" },
  { title: company.phone, detail: "Pomoc w\u00a0doborze, odbiera osoba, która zna magazyn" },
  { title: `Rabat ${bulkDiscountPercents()}`, detail: `Od\u00a0koszyka za\u00a0${bulkDiscountThresholds()}` },
  { title: "Dostawa 0\u00a0zł", detail: `Przy zamówieniu od\u00a0${company.freeShippingFrom}` },
];

function bulkDiscountPercents() {
  const percents = company.bulkDiscounts.map((discount) => discount.percent);
  return percents.join(" i\u00a0");
}

function bulkDiscountThresholds() {
  const thresholds = company.bulkDiscounts.map((discount) => discount.from);
  return thresholds.join(" i\u00a0");
}

function Perks() {
  return (
    <dl className="mt-6 grid gap-x-3 gap-y-2 text-small sm:grid-cols-2 lg:grid-cols-4 *:reveal">
      {perks.map((perk) => (
        <div key={perk.title} className="border-t border-ink/15 pt-1.5">
          <dt className="font-medium">{perk.title}</dt>
          <dd className="text-mute">{perk.detail}</dd>
        </div>
      ))}
    </dl>
  );
}
