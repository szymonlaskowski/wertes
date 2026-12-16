import { expect, test } from "bun:test";
import { readCurrentPrice, repairZeroVariablePrice, withPolishAmounts } from "./price-html";

const nitrixParentPrice =
  '<span class="price">\n <span class="amount amount--netto">0.00<small class="woocommerce-price-suffix"> zł netto</small></span>\n' +
  ' <del><span class="amount amount--netto">4.62<small class="woocommerce-price-suffix"> zł netto</small></span></del><br>' +
  '<span class="amount">0.00<small class="woocommerce-price-suffix"> zł brutto</small></span>\n' +
  ' <del><span class="amount">5.68<small class="woocommerce-price-suffix"> zł brutto</small></span></del></span>';

test("a variable product priced at zero shows its cheapest variant instead", () => {
  const repaired = repairZeroVariablePrice(nitrixParentPrice, { min_amount: "314", max_amount: "568" });

  expect(readCurrentPrice(repaired.replaceAll("od ", ""))).toEqual({ net: 2.55, gross: 3.14 });
  expect(repaired).toContain("od 2.55");
});

test("a real price passes through untouched", () => {
  const variantPrice =
    '<span class="price"><span class="amount amount--netto">4.62<small> zł netto</small></span><br><span class="amount">5.68<small> zł brutto</small></span></span>';

  expect(repairZeroVariablePrice(variantPrice, null)).toBe(variantPrice);
  expect(readCurrentPrice(variantPrice)).toEqual({ net: 4.62, gross: 5.68 });
});

test("the current price ignores the crossed out former price", () => {
  expect(readCurrentPrice(nitrixParentPrice)).toEqual({ net: 0, gross: 0 });
});

test("prices from WordPress read with a Polish decimal comma, thousands included", () => {
  const wordpressPrice =
    '<span class="price"><span class="amount amount--netto">8 589.39<small> zł netto</small></span><br><span class="amount">10 564.95<small> zł brutto</small></span></span>';

  const shownPrice = withPolishAmounts(wordpressPrice);

  expect(shownPrice).toContain(">8589,39<");
  expect(shownPrice).toContain(">10\u00a0564,95<");
  expect(readCurrentPrice(wordpressPrice)).toEqual({ net: 8589.39, gross: 10564.95 });
  expect(readCurrentPrice(shownPrice)).toEqual({ net: 8589.39, gross: 10564.95 });
});
