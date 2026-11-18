import { expect, test } from "bun:test";
import { chapterList, claimFormUrl, cleanPageHtml, logoFormats, withoutRepeatedTitle } from "./wordpress-pages";

const site = "https://wp.example";

test("page html drops the duplicate title and links shop pages locally", () => {
  const html =
    '<h1 class="wp-block-heading">Reklamacje</h1>' +
    '<p>Zobacz <a href="https://wertes.pl/regulamin/">regulamin</a>, ' +
    '<a href="https://wp.example/tabela-rozmiarow-base/">tabelę</a>, ' +
    '<a href="https://wertes.pl/tabela-rozmiarow-portwest">Portwest</a> ' +
    'i <a href="https://wp.example/moje-konto/">konto</a>.</p>';

  expect(cleanPageHtml(html, site, "Reklamacje")).toBe(
    '<p>Zobacz <a href="/regulamin/">regulamin</a>, ' +
      '<a href="/tabela-rozmiarow-base/">tabelę</a>, ' +
      '<a href="/tabela-rozmiarow-portwest/">Portwest</a> ' +
      'i <a href="https://wp.example/moje-konto/">konto</a>.</p>',
  );
});

test("page html drops a first block that repeats the title, keeps other headings", () => {
  const html =
    '<div style="height:39px" class="wp-block-spacer"></div>' +
    "<h2><strong>Tabela rozmiarów &#8211; rawpol</strong></h2>" +
    "<h2>Tabela rozmiarów rękawic</h2>";

  expect(cleanPageHtml(html, site, "Tabela rozmiarów – rawpol")).toBe(
    '<h2 id="rozdzial-1">Tabela rozmiarów rękawic</h2>',
  );
});

test("an article loses a first heading of any level that repeats its title", () => {
  const html = '<h3 class="wp-block-heading">Ocieplane Rękawice &#8211; Komfort</h3><h3>Wstęp</h3>';

  expect(withoutRepeatedTitle(html, "Ocieplane Rękawice – Komfort")).toBe("<h3>Wstęp</h3>");
  expect(withoutRepeatedTitle(html, "Inny tytuł")).toBe(html);
});

test("a heading written as a sentence becomes a paragraph", () => {
  const html = "<h2><strong>Masz prawo złożyć reklamację.</strong></h2><h2>§ 1. Postanowienia ogólne</h2>";

  expect(cleanPageHtml(html, site, "Reklamacje")).toBe(
    '<p><strong>Masz prawo złożyć reklamację.</strong></p><h2 id="rozdzial-1">§ 1. Postanowienia ogólne</h2>',
  );
});

test("chapters get anchors and a list, numbered headings get a step number", () => {
  const html =
    '<p class="has-text-align-center"><strong>ROZDZIAŁ 9.&nbsp;</strong><strong>WŁASNOŚĆ INTELEKTUALNA</strong></p>' +
    "<p><strong>§ 1. Towary</strong></p>" +
    "<h2><strong>§ 2. Cookies</strong></h2>" +
    "<h3>6.<strong>Jakie produkty?</strong></h3>" +
    '<h3 class="wp-block-heading"><strong>2.</strong> <strong>Wycena</strong></h3>';

  const cleanHtml = cleanPageHtml(html, site, "Regulamin");

  expect(cleanHtml).toBe(
    '<h2 id="rozdzial-1">ROZDZIAŁ 9. WŁASNOŚĆ INTELEKTUALNA</h2>' +
      "<p><strong>§ 1. Towary</strong></p>" +
      '<h2 id="rozdzial-2"><strong>§ 2. Cookies</strong></h2>' +
      '<h3 class="step-heading"><span class="step-number">6</span><span><strong>Jakie produkty?</strong></span></h3>' +
      '<h3 class="step-heading"><span class="step-number">2</span><span><strong>Wycena</strong></span></h3>',
  );
  expect(chapterList(cleanHtml)).toEqual([
    { id: "rozdzial-1", title: "Własność intelektualna" },
    { id: "rozdzial-2", title: "Cookies" },
  ]);
});

test("logo formats come from headings followed by a size, the claim form from its link", () => {
  const html =
    "<h3>Haft – co to jest?</h3><p>Opis.</p>" +
    "<h3><strong>Mały haft</strong></h3><p>Obszar <strong>11 × 4 cm</strong>.</p>" +
    '<p><a href="https://zwroty.responso.com/abc">Formularz</a></p>';

  expect(logoFormats(html)).toEqual([{ name: "Mały haft", widthCm: 11, heightCm: 4 }]);
  expect(claimFormUrl(html)).toBe("https://zwroty.responso.com/abc");
  expect(claimFormUrl("<p>Bez formularza</p>")).toBeNull();
});

test("the returns widget becomes a link and no script from WordPress survives", () => {
  const html =
    '<div id="ak_returns_banner_abc"></div><script src="https://cdn.allekurier.pl/mail-box/banner.js?hid=abc"></script>' +
    "<script>track()</script><p>Zwroty</p>";

  expect(cleanPageHtml(html, site, "Zwrot zamówienia")).toBe(
    '<p>Zwrot nadasz w Paczkomacie albo w punkcie przez <a href="https://wygodnezwroty.pl/wertes">Wygodne Zwroty</a>.</p>' +
      "<p>Zwroty</p>",
  );
});

test("hotlinked images, empty list items and split lists are tidied", () => {
  const html =
    `<table><tr><th><img src="https://rawpol.global/xs.png" loading="lazy" /></th></tr></table>` +
    `<img width="10" src="${site}/wp-content/uploads/chart.jpg" />` +
    '<ul class="wp-block-list"><li></li><li>Wertes.pl</li></ul>\n\n<ul class="wp-block-list"><li>Wiązowa 12</li></ul>';

  expect(cleanPageHtml(html, site, "Zwrot zamówienia")).toBe(
    "<table><tr><th></th></tr></table>" +
      `<img width="10" src="${site}/wp-content/uploads/chart.jpg" />` +
      '<ul class="wp-block-list"><li>Wertes.pl</li><li>Wiązowa 12</li></ul>',
  );
});
