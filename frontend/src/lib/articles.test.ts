import { expect, test } from "bun:test";
import { articleExcerpt, cleanArticleHtml, linkedProductSlugs, readingMinutes } from "./articles";

const site = "https://wp.example";

test("links to products and categories on the live shop become local", () => {
  const html = `<a href="https://wertes.pl/produkty/artykuly-bhp/">BHP</a><a href="https://wertes.pl/o-nas/">O nas</a>`;
  expect(cleanArticleHtml(html, site)).toBe(`<a href="/produkty/artykuly-bhp/">BHP</a><a href="https://wertes.pl/o-nas/">O nas</a>`);
});

test("article html loses lightbox icons and inline colors, product links become local", () => {
  const html = [
    `<p><mark style="color:#f00" class="has-inline-color">Uwaga</mark></p>`,
    `<figure><img src="${site}/a.jpg"><a href="${site}/a.jpg" class="wpcp-lightbox-trigger"><span><svg><path d="M0"/></svg></span></a></figure>`,
    `<a href="${site}/produkt/artykuly-bhp/reis/rekawice-rdz/">RDZ</a>`,
  ].join("");
  expect(cleanArticleHtml(html, site)).toBe(
    `<p><mark class="has-inline-color">Uwaga</mark></p><figure><img src="${site}/a.jpg"></figure><a href="/produkt/artykuly-bhp/reis/rekawice-rdz/">RDZ</a>`,
  );
});

test("article html keeps one top heading and drops numbers typed into an ordered list", () => {
  const html = `<h1 class="wp-block-heading">Proces</h1><ol><li>1. Wybierz</li><li>10. Zapłać</li><li>1.5 m liny</li></ol><ul><li>2. miejsce</li></ul>`;
  expect(cleanArticleHtml(html, site)).toBe(
    `<h2 class="wp-block-heading">Proces</h2><ol><li>Wybierz</li><li>Zapłać</li><li>1.5 m liny</li></ol><ul><li>2. miejsce</li></ul>`,
  );
});

test("linked products are listed once, in order of appearance", () => {
  const html = `<a href="/produkt/a/rdz/">x</a><a href="/produkt/b/nitrix/">y</a><a href="/produkt/a/rdz/">z</a>`;
  expect(linkedProductSlugs(html)).toEqual(["rdz", "nitrix"]);
});

test("reading time is at least one minute", () => {
  expect(readingMinutes("<p>krótko</p>")).toBe(1);
  expect(readingMinutes(`<p>${"słowo ".repeat(1000)}</p>`)).toBe(5);
});

test("excerpt skips the repeated title and the table of contents headings", () => {
  const article = {
    date: "2024-10-28T10:00:00",
    slug: "worek",
    title: { rendered: "Worek Big Bag na 1000 kg" },
    excerpt: { rendered: "<p>Plan Artykułu Worek Big Bag na 1000 kg Wstęp Współczesny przemysł budowlany [&hellip;]</p>" },
  };
  expect(articleExcerpt(article)).toBe("Współczesny przemysł budowlany…");
});

test("excerpt of a post without a title still ends", () => {
  const article = {
    date: "2024-10-28T10:00:00",
    slug: "bez-tytulu",
    title: { rendered: "" },
    excerpt: { rendered: "<p>Treść wpisu</p>" },
  };
  expect(articleExcerpt(article)).toBe("Treść wpisu");
});
