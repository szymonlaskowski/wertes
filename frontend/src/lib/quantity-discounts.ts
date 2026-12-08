export type QuantityDiscountTier = { fromQuantity: number; percentOff: number };

const FULL_PRICE_PERCENT = 100;
const GROSZE_PER_ZLOTY = 100;

export function parseQuantityDiscountTiers(productPageHtml: string) {
  const tableStart = productPageHtml.indexOf("plugify_tbl_row");
  if (tableStart === -1) {
    return [];
  }
  const tableEnd = productPageHtml.indexOf("</table>", tableStart);
  const firstTable = productPageHtml.slice(tableStart, tableEnd);

  const tiers: QuantityDiscountTier[] = [];
  const tierRows = firstTable.matchAll(/id="qtystrt" value="(\d+)"[\s\S]*?plugify_typ_col[^>]*>\s*(\d+(?:[.,]\d+)?)%/g);
  for (const [, fromQuantity, percentOff] of tierRows) {
    tiers.push({ fromQuantity: Number(fromQuantity), percentOff: Number(percentOff.replace(",", ".")) });
  }
  return tiers;
}

export function findActiveTier(tiers: QuantityDiscountTier[], quantity: number) {
  let activeTier: QuantityDiscountTier | null = null;
  for (const tier of tiers) {
    if (quantity >= tier.fromQuantity) {
      activeTier = tier;
    }
  }
  return activeTier;
}

export function discountedAmount(amount: number, percentOff: number) {
  const percentStillPaid = FULL_PRICE_PERCENT - percentOff;
  const discountedGrosze = Math.round(amount * percentStillPaid * (GROSZE_PER_ZLOTY / FULL_PRICE_PERCENT));
  return discountedGrosze / GROSZE_PER_ZLOTY;
}
