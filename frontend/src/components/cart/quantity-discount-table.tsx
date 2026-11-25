import { readCurrentPrice } from "@/lib/price-html";
import { type QuantityDiscountTier, discountedAmount, findActiveTier } from "@/lib/quantity-discounts";

export type QuantityDiscountOffer = { tiers: QuantityDiscountTier[]; countOf: string; priceHtml: string };

type UnitPrice = NonNullable<ReturnType<typeof readCurrentPrice>>;

const zloty = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" });

export function QuantityDiscountTable({ offer, quantity }: { offer: QuantityDiscountOffer; quantity: number }) {
  if (offer.tiers.length === 0) {
    return null;
  }

  const unitPrice = readCurrentPrice(offer.priceHtml);
  const hasUnitPrice = unitPrice !== null && unitPrice.gross > 0;
  const activeTier = findActiveTier(offer.tiers, quantity);
  let activePercentOff = 0;
  if (activeTier !== null) {
    activePercentOff = activeTier.percentOff;
  }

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
          {offer.tiers.map((tier, index) => (
            <TierRow
              key={tier.fromQuantity}
              tier={tier}
              nextTier={offer.tiers.at(index + 1)}
              countOf={offer.countOf}
              unitPrice={hasUnitPrice ? unitPrice : null}
              isActive={tier === activeTier}
            />
          ))}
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

type TierRowProps = {
  tier: QuantityDiscountTier;
  nextTier: QuantityDiscountTier | undefined;
  countOf: string;
  unitPrice: UnitPrice | null;
  isActive: boolean;
};

function TierRow({ tier, nextTier, countOf, unitPrice, isActive }: TierRowProps) {
  let rowClassName: string | undefined;
  if (isActive) {
    rowClassName = "bg-accent font-semibold";
  }

  return (
    <tr aria-current={isActive} className={rowClassName}>
      <td>{rangeText(tier, nextTier, countOf)}</td>
      <td className="text-right">−{tier.percentOff}%</td>
      {unitPrice !== null && (
        <>
          <td className="text-right">{zloty.format(discountedAmount(unitPrice.net, tier.percentOff))}</td>
          <td className="text-right font-semibold">{zloty.format(discountedAmount(unitPrice.gross, tier.percentOff))}</td>
        </>
      )}
    </tr>
  );
}

function rangeText(tier: QuantityDiscountTier, nextTier: QuantityDiscountTier | undefined, countOf: string) {
  if (nextTier === undefined) {
    return `od ${tier.fromQuantity} ${countOf}`;
  }
  return `${tier.fromQuantity}–${nextTier.fromQuantity - 1} ${countOf}`;
}
