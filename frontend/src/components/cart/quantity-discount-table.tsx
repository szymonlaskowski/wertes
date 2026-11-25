import { readCurrentPrice } from "@/lib/price-html";
import { type QuantityDiscountTier, discountedAmount, findActiveTier } from "@/lib/quantity-discounts";

export type QuantityDiscountOffer = { tiers: QuantityDiscountTier[]; countOf: string; priceHtml: string };

const zloty = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" });

export function QuantityDiscountTable({ offer, quantity }: { offer: QuantityDiscountOffer; quantity: number }) {
  if (offer.tiers.length === 0) {
    return null;
  }

  const unitPrice = readCurrentPrice(offer.priceHtml);
  const hasUnitPrice = unitPrice !== null && unitPrice.gross > 0;
  const activeTier = findActiveTier(offer.tiers, quantity);
  const activePercentOff = activeTier === null ? 0 : activeTier.percentOff;

  return (
    <section aria-labelledby="rabat-ilosciowy">
      <h2 id="rabat-ilosciowy" className="font-semibold">
        Rabat ilościowy
      </h2>
      <table className="mt-1 w-full text-small tabular-nums [&_td]:px-0.5 [&_th]:px-0.5">
        <thead className="text-mute">
          <tr>
            <th scope="col" className="text-left font-normal">
              Ilość
            </th>
            <th scope="col" className="text-right font-normal">
              Rabat
            </th>
            {hasUnitPrice && (
              <>
                <th scope="col" className="text-right font-normal">
                  Netto
                </th>
                <th scope="col" className="text-right font-normal">
                  Brutto
                </th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {offer.tiers.map((tier, index) => {
            const isActive = tier === activeTier;
            return (
              <tr key={tier.fromQuantity} aria-current={isActive ? "true" : undefined} className={isActive ? "bg-accent font-semibold" : undefined}>
                <td>{rangeText(tier, offer.tiers.at(index + 1), offer.countOf)}</td>
                <td className="text-right">−{tier.percentOff}%</td>
                {hasUnitPrice && (
                  <>
                    <td className="text-right">{zloty.format(discountedAmount(unitPrice.net, tier.percentOff))}</td>
                    <td className="text-right font-semibold">{zloty.format(discountedAmount(unitPrice.gross, tier.percentOff))}</td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      {hasUnitPrice && (
        <p aria-live="polite" className="mt-1 text-small">
          {quantity} {offer.countOf}:{" "}
          <b className="font-semibold">{zloty.format(discountedAmount(unitPrice.gross, activePercentOff) * quantity)} brutto</b>
          <span className="text-mute"> ({zloty.format(discountedAmount(unitPrice.net, activePercentOff) * quantity)} netto)</span>
        </p>
      )}
    </section>
  );
}

function rangeText(tier: QuantityDiscountTier, nextTier: QuantityDiscountTier | undefined, countOf: string) {
  if (nextTier === undefined) {
    return `od ${tier.fromQuantity} ${countOf}`;
  }
  return `${tier.fromQuantity}–${nextTier.fromQuantity - 1} ${countOf}`;
}
