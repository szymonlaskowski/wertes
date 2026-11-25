import { expect, test } from "bun:test";
import {
  parseDocuments,
  parseLinkedVariants,
  parsePackagingFacts,
  parseResponsibleParties,
  parseSizeChartImage,
  parseVariantExtras,
} from "./product-page-extras";

test("packaging facts come from the technical parameters paragraph", () => {
  const html =
    '<div class="product-params__content">\n <p>EAN 5907522961329<br />Producent: REIS<br />Cena dotyczy 1: pary<br />Małe opakowanie: 12.00<br />Ilość w kartonie: 120.00</p>';

  expect(parsePackagingFacts(html)).toEqual({
    ean: "5907522961329",
    priceAppliesTo: "pary",
    smallPackage: "12",
    cartonQuantity: "120",
  });
});

test("each variation keeps its own EAN and next delivery date", () => {
  const variations = [
    {
      variation_id: 829843,
      ean: '<div class="woocommerce_custom_field">EAN: <span>5907522961329</span></div>',
      next_delivery_date: '<div class="woocommerce_custom_field">Data następnej dostawy: <span>20261215</span></div>',
    },
  ];
  const html = `<form data-product_variations="${JSON.stringify(variations).replaceAll('"', "&quot;")}">`;

  expect(parseVariantExtras(html)).toEqual([{ variationId: 829843, ean: "5907522961329", nextDelivery: "15.12.2026" }]);
});

test("documents are named after their files", () => {
  const html =
    '<h2 class="product-download-files__title">Pliki</h2><a class="product-download-files__item-file d-block"\n href="https://x/Deklaracja-zgodnosci-RHOTPINK-PU-RW.pdf">Dokument 1</a></section>';

  expect(parseDocuments(html)).toEqual([{ name: "Deklaracja zgodnosci RHOTPINK PU RW", url: "https://x/Deklaracja-zgodnosci-RHOTPINK-PU-RW.pdf" }]);
});

test("responsible parties keep their role and labelled rows", () => {
  const html =
    '<div id="gpsr"><h2>Podmiot odpowiedzialny</h2><h3>Producent</h3><div><div class="wertes-gpsr__row">Nazwa:<strong>MSA POLSKA</strong></div><div class="wertes-gpsr__row">Kraj:<strong>Polska</strong></div></div></section>';

  expect(parseResponsibleParties(html)).toEqual([
    { role: "Producent", rows: [{ label: "Nazwa", value: "MSA POLSKA" }, { label: "Kraj", value: "Polska" }] },
  ]);
});

test("a RAW-POL product brings its own size chart", () => {
  const html = '<img src="https://assets.rawpol.com/sizetables/NITRIX.jpg?v=1" alt="Tabela rozmiarów" loading="lazy">';

  expect(parseSizeChartImage(html)).toBe("https://assets.rawpol.com/sizetables/NITRIX.jpg?v=1");
  expect(parseSizeChartImage("<p>bez tabeli</p>")).toBeNull();
});

test("linked colour variants are separate product links", () => {
  const html =
    '<h2 class="product-params__title">Zobacz inne warianty</h2><a class="d-block" href="https://x/kask-bialy/"><div><img width="1" class="a" src="https://x/bialy.jpg" alt=""></div></a></section>';

  expect(parseLinkedVariants(html)).toEqual([{ url: "https://x/kask-bialy/", image: "https://x/bialy.jpg", name: "Kask bialy" }]);
});
