import Image from "next/image";
import Link from "next/link";
import { toLocalPath } from "@/lib/catalog-paths";
import { type StockLevel, StockDot, stockLevelOf } from "@/components/stock-dot";
import { company } from "@/lib/company";
import type { SaleUnit } from "@/lib/sale-unit";
import { type Product, listVariationDetails, wordpressUrl } from "@/lib/store-api";
import { buildVariantPicker } from "@/lib/variations";
import type {
  LinkedVariant,
  PackagingFacts,
  ProductDocument,
  RatedNorm,
  ResponsibleParty,
} from "@/lib/product-page-extras";
import type { WordpressProductPage } from "@/lib/wordpress-product-page";
import { ProductPrice } from "./product-price";
import { PurchaseForm } from "./purchase-form";
import { SizeChartLink } from "./size-chart-link";
import { VariantPurchaseForm } from "./variant-purchase-form";

const AVAILABILITY_ATTRIBUTE = "Dostępność";

type PurchasePanelProps = { product: Product; unit: SaleUnit; wordpressProductPage: WordpressProductPage };

export async function PurchasePanel({ product, unit, wordpressProductPage }: PurchasePanelProps) {
  const cartUrl = wordpressUrl("/koszyk/");
  const offersVariants = product.type === "variable";
  const sizeChartImage = wordpressProductPage.sizeChartImage;

  if (offersVariants) {
    const variationDetails = await listVariationDetails(product.id);
    return (
      <VariantPurchaseForm
        productId={product.id}
        productPriceHtml={product.price_html}
        picker={buildVariantPicker(product, variationDetails, wordpressProductPage.variantExtras)}
        cartUrl={cartUrl}
        sizeChart={<SizeChartLink productChartImage={sizeChartImage} />}
        quantityDiscountTiers={wordpressProductPage.quantityDiscountTiers}
        unit={unit}
      />
    );
  }

  return (
    <>
      <ProductPrice priceHtml={product.price_html} unit={unit} />
      <Availability
        level={stockLevelOf(product.is_in_stock, product.low_stock_remaining)}
        nextDelivery={wordpressProductPage.nextDelivery}
      />
      {sizeChartImage !== null && <SizeChartLink productChartImage={sizeChartImage} />}
      {product.is_in_stock && (
        <PurchaseForm
          productId={product.id}
          cartUrl={cartUrl}
          unit={unit}
          quantityDiscounts={{
            tiers: wordpressProductPage.quantityDiscountTiers,
            countOf: unit.countOf,
            priceHtml: product.price_html,
          }}
        />
      )}
    </>
  );
}

export function attributeValues(product: Product, attributeName: string) {
  const attribute = product.attributes.find((candidate) => candidate.name === attributeName);
  if (!attribute) {
    return [];
  }
  return attribute.terms.map((term) => term.name);
}

function Availability({ level, nextDelivery }: { level: StockLevel; nextDelivery: string | null }) {
  if (level === "available") {
    return (
      <p className="flex items-center gap-1 text-small">
        <StockDot level={level} />
        Na stanie, wysyłka w 48 h
      </p>
    );
  }
  if (level === "low") {
    return (
      <p className="flex items-center gap-1 text-small">
        <StockDot level={level} />
        Mało sztuk na stanie, wysyłka w 48 h
      </p>
    );
  }
  if (nextDelivery !== null) {
    return (
      <p className="flex flex-wrap items-center gap-x-1 text-small">
        <StockDot level="out" />
        Brak w magazynie, przewidywana dostawa {nextDelivery}
      </p>
    );
  }

  return (
    <p className="flex flex-wrap items-center gap-x-1 text-small">
      <StockDot level="out" />
      Brak w magazynie, zapytaj o termin:
      <a href={company.phoneHref} className="link-line">
        {company.phone}
      </a>
    </p>
  );
}

export function Description({ html }: { html: string }) {
  if (!html) {
    return null;
  }

  return (
    <section aria-labelledby="opis">
      <h2 id="opis" className="mb-1 font-semibold">
        Opis produktu
      </h2>
      <div
        className="gap-6 md:columns-2 [&_:is(h2,h3,h4)]:break-after-avoid [&_:is(h2,h3,h4)]:mt-3 [&_:is(h2,h3,h4)]:mb-1 [&_:is(h2,h3,h4)]:font-semibold [&_p]:mb-2"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </section>
  );
}

export function Parameters({ product, packaging }: { product: Product; packaging: PackagingFacts }) {
  const parameters = product.attributes.filter(
    (attribute) => !attribute.has_variations && attribute.name !== AVAILABILITY_ATTRIBUTE,
  );
  const isSimpleProduct = product.type !== "variable";

  return (
    <section aria-labelledby="parametry">
      <h2 id="parametry" className="mb-1 font-semibold">
        Dane techniczne
      </h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        {product.sku && <ParameterRow name="Kod" value={product.sku} />}
        {isSimpleProduct && packaging.ean !== null && <ParameterRow name="EAN" value={packaging.ean} />}
        {packaging.priceAppliesTo !== null && <ParameterRow name="Cena dotyczy 1" value={packaging.priceAppliesTo} />}
        {packaging.smallPackage !== null && <ParameterRow name="Małe opakowanie" value={packaging.smallPackage} />}
        {packaging.cartonQuantity !== null && <ParameterRow name="Ilość w kartonie" value={packaging.cartonQuantity} />}
        {parameters.map((attribute) => (
          <ParameterRow
            key={attribute.name}
            name={attribute.name}
            value={attribute.terms.map((term) => term.name).join(", ")}
          />
        ))}
      </dl>
    </section>
  );
}

function ParameterRow({ name, value }: { name: string; value: string }) {
  return (
    <div className="contents">
      <dt className="text-mute">{name}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export function Documents({ documents }: { documents: ProductDocument[] }) {
  if (documents.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="dokumenty">
      <h2 id="dokumenty" className="mb-1 font-semibold">
        Dokumenty
      </h2>
      <ul className="grid gap-1">
        {documents.map((document) => (
          <li key={document.url}>
            <a href={document.url} target="_blank" rel="noopener" className="link-line">
              {document.name}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function RatedNorms({ ratedNorms }: { ratedNorms: RatedNorm[] }) {
  if (ratedNorms.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="parametry-norm">
      <h2 id="parametry-norm" className="mb-1 font-semibold">
        Parametry norm
      </h2>
      <ul className="grid gap-1">
        {ratedNorms.map((ratedNorm) => (
          <li key={ratedNorm.norm}>
            <p>{ratedNorm.norm}</p>
            {ratedNorm.explanation !== null && <p className="text-small text-mute">{ratedNorm.explanation}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ProductProperties({ properties }: { properties: string[] }) {
  if (properties.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="wlasciwosci-produktu">
      <h2 id="wlasciwosci-produktu" className="mb-1 font-semibold">
        Właściwości produktu
      </h2>
      <ul className="grid gap-1">
        {properties.map((property) => (
          <li key={property}>{property}</li>
        ))}
      </ul>
    </section>
  );
}

export function ResponsibleParties({ parties }: { parties: ResponsibleParty[] }) {
  if (parties.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="podmiot-odpowiedzialny">
      <h2 id="podmiot-odpowiedzialny" className="mb-1 font-semibold">
        Podmiot odpowiedzialny
      </h2>
      <div className="grid gap-2">
        {parties.map((party) => (
          <div key={party.role}>
            <h3 className="text-small text-mute">{party.role}</h3>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 text-small">
              {party.rows.map((row) => (
                <ParameterRow key={row.label} name={row.label} value={row.value} />
              ))}
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}

export function LinkedVariants({ variants }: { variants: LinkedVariant[] }) {
  if (variants.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="inne-warianty">
      <h2 id="inne-warianty" className="mb-1 font-semibold">
        Zobacz inne warianty
      </h2>
      <ul className="flex flex-wrap gap-1">
        {variants.map((variant) => (
          <li key={variant.url}>
            <Link
              href={toLocalPath(variant.url)}
              prefetch={true}
              transitionTypes={["variant-switch"]}
              className="relative block size-8 bg-surface outline-2 outline-transparent mouse:hover:outline-ink focus-visible:outline-ink"
            >
              <Image src={variant.image} alt={variant.name} fill sizes="64px" className="object-contain p-0.5 mix-blend-multiply" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
