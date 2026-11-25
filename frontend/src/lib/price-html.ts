const CURRENT_NET_AMOUNT = /amount amount--netto">([\d.]+)/;
const CURRENT_GROSS_AMOUNT = /class="amount">([\d.]+)/;
const FORMER_PRICE = /<del>[\s\S]*?<\/del>/g;
const STANDARD_POLISH_VAT_RATIO = 1.23;

export type PriceRange = { min_amount: string; max_amount: string } | null;

export function readCurrentPrice(priceHtml: string) {
  const currentPriceHtml = priceHtml.replace(FORMER_PRICE, "");
  const net = currentPriceHtml.match(CURRENT_NET_AMOUNT);
  const gross = currentPriceHtml.match(CURRENT_GROSS_AMOUNT);
  if (!net || !gross) {
    return null;
  }
  return { net: Number(net[1]), gross: Number(gross[1]) };
}

export function repairZeroVariablePrice(priceHtml: string, priceRange: PriceRange) {
  const currentPrice = readCurrentPrice(priceHtml);
  const showsZeroPrice = currentPrice !== null && currentPrice.gross === 0;
  if (!showsZeroPrice || priceRange === null) {
    return priceHtml;
  }

  const netToGross = grossToNetRatio(priceHtml);
  const lowestGross = Number(priceRange.min_amount) / 100;
  const lowestNet = lowestGross / netToGross;
  const startsAt = priceRange.min_amount === priceRange.max_amount ? "" : "od ";
  return (
    `<span class="price"><span class="amount amount--netto">${startsAt}${lowestNet.toFixed(2)}<small class="woocommerce-price-suffix"> zł netto</small></span>` +
    `<br><span class="amount">${startsAt}${lowestGross.toFixed(2)}<small class="woocommerce-price-suffix"> zł brutto</small></span></span>`
  );
}

function grossToNetRatio(priceHtml: string) {
  const formerAmounts = [...priceHtml.matchAll(/<del><span class="amount[^"]*">([\d.]+)/g)].map((match) => Number(match[1]));
  const [formerNet, formerGross] = formerAmounts;
  const hasFormerNetAndGross = formerNet > 0 && formerGross > 0;
  if (!hasFormerNetAndGross) {
    return STANDARD_POLISH_VAT_RATIO;
  }
  return formerGross / formerNet;
}
