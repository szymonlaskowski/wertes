import { expect, test } from "bun:test";
import {
  parseDocuments,
  parseLinkedVariants,
  parsePackagingFacts,
  parseProductProperties,
  parseRatedNorms,
  parseResponsibleParties,
  parseSizeChartImage,
  parseVariantExtras,
} from "./product-page-extras";

test("rated norms and product properties come from the RAW-POL block under the description", () => {
  const html =
    '<div class="rawpol-info"> <p class="title mb-2">Normy</p> <ul> <li>EN ISO 21420:2020</li> ' +
    "<li>EN 388:2016+A1:2018 &#8211; 3121X <small>(ścieranie: 3, przecięcie: 1)</small></li> </ul> " +
    '<p class="title mb-2">Właściwości produktu</p> <ul> <li>Odporność na smary</li> </ul> </div>' +
    '<p class="title">Normy</p><ul><li>spoza bloku</li></ul>';

  expect(parseRatedNorms(html)).toEqual([
    { norm: "EN ISO 21420:2020", explanation: null },
    { norm: "EN 388:2016+A1:2018 – 3121X", explanation: "ścieranie: 3, przecięcie: 1" },
  ]);
  expect(parseProductProperties(html)).toEqual(["Odporność na smary"]);
  expect(parseRatedNorms("<p>bez normy</p>")).toEqual([]);
});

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

test("a document file name with a bare percent sign keeps its raw name", () => {
  const html =
    '<h2 class="product-download-files__title">Pliki</h2><a class="product-download-files__item-file" href="https://x/Rabat-100%-karta.pdf">Dokument</a></section>';

  expect(parseDocuments(html)).toEqual([{ name: "Rabat 100% karta", url: "https://x/Rabat-100%-karta.pdf" }]);
});

test("a section cut off before its end is ignored instead of swallowing the rest of the page", () => {
  const html =
    '<h2 class="product-download-files__title">Pliki</h2><a class="product-download-files__item-file" href="https://x/karta.pdf">Dokument</a>';

  expect(parseDocuments(html)).toEqual([]);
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

test("a linked variant slug with a bare percent sign keeps its raw name", () => {
  const html =
    '<h2>Zobacz inne warianty</h2><a class="d-block" href="https://x/kask-100%-bialy/"><img src="https://x/bialy.jpg"></a></section>';

  expect(parseLinkedVariants(html)).toEqual([{ url: "https://x/kask-100%-bialy/", image: "https://x/bialy.jpg", name: "Kask 100% bialy" }]);
});
