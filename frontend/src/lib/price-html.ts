const CURRENT_NET_AMOUNT = /amount amount--netto">([\d.]+)/;
const CURRENT_GROSS_AMOUNT = /class="amount">([\d.]+)/;
const FORMER_PRICE = /<del>[\s\S]*?<\/del>/g;
const STANDARD_POLISH_VAT_RATIO = 1.23;
const GROSZE_PER_ZLOTY = 100;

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

  const lowestGross = Number(priceRange.min_amount) / GROSZE_PER_ZLOTY;
  const lowestNet = lowestGross / netToGrossRatio(priceHtml);
  const variantsCostTheSame = priceRange.min_amount === priceRange.max_amount;
  let startsAt = "od ";
  if (variantsCostTheSame) {
    startsAt = "";
  }
  return (
    `<span class="price"><span class="amount amount--netto">${startsAt}${lowestNet.toFixed(2)}<small class="woocommerce-price-suffix"> zł netto</small></span>` +
    `<br><span class="amount">${startsAt}${lowestGross.toFixed(2)}<small class="woocommerce-price-suffix"> zł brutto</small></span></span>`
  );
}

function netToGrossRatio(priceHtml: string) {
  const formerAmounts: number[] = [];
  for (const match of priceHtml.matchAll(/<del><span class="amount[^"]*">([\d.]+)/g)) {
    formerAmounts.push(Number(match[1]));
  }
  const [formerNet, formerGross] = formerAmounts;
  const hasFormerNetAndGross = formerNet > 0 && formerGross > 0;
  if (!hasFormerNetAndGross) {
    return STANDARD_POLISH_VAT_RATIO;
  }
  return formerGross / formerNet;
}
