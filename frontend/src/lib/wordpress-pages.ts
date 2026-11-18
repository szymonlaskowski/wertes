import { type } from "arktype";
import { cacheLife } from "next/cache";
import { cleanArticleHtml } from "./articles";
import { decodeHtmlEntities } from "./html-entities";
import { LIVE_SHOP_URL } from "./site-url";
import { getFromWordpress } from "./store-api";

export const SIZE_TABLES = [
  { brand: "Portwest", covers: "Odzież, obuwie, rękawice", slug: "tabela-rozmiarow-portwest" },
  { brand: "Base", covers: "Obuwie", slug: "tabela-rozmiarow-base" },
  { brand: "Rawpol", covers: "Odzież, obuwie, rękawice", slug: "tabela-rozmiarow-rawpol" },
];

export const CONTENT_PAGE_SLUGS = [
  "regulamin",
  "polityka-prywatnosci",
  "zwroty-i-wymiany",
  "reklamacje",
  "rabaty-na-duze-zamowienia",
  "znakowanie-odziezy",
  ...SIZE_TABLES.map((table) => table.slug),
];

const LOCAL_PAGE_SLUGS = [...CONTENT_PAGE_SLUGS, "tabele-rozmiarow", "o-nas", "kontakt"];

const RETURNS_WIDGET = /<div id="ak_returns_banner_[^"]*"><\/div>\s*<script[^>]*><\/script>/;
const RETURNS_SHIPPING_LINK =
  '<p>Zwrot nadasz w Paczkomacie albo w punkcie przez <a href="https://wygodnezwroty.pl/wertes">Wygodne Zwroty</a>.</p>';
const LEADING_TEXT_BLOCK = /^(?:\s|<div[^>]*wp-block-spacer[^>]*><\/div>)*<(h[1-6]|p)[^>]*>([\s\S]*?)<\/\1>/;
const BOLD_ONLY_PARAGRAPH = /<p[^>]*>\s*((?:<strong>[^<]*<\/strong>)+)\s*<\/p>/g;
const CHAPTER_WORD = "ROZDZIAŁ";
const CHAPTER_NUMBER_PREFIX = /^(?:ROZDZIAŁ|§)\s*\d+\.\s*/;
const NUMBERED_STEP_HEADING = /<h3[^>]*>\s*(?:<strong>)?(\d+)\.(?:<\/strong>)?\s*([\s\S]*?)<\/h3>/g;
const CLAIM_FORM_LINK = /href="(https:\/\/zwroty\.responso\.com\/[^"]+)"/;
const SIZE_IN_CENTIMETRES = /(\d+)\s*×\s*(\d+)\s*cm/;

const textWithEntities = type("string").pipe(decodeHtmlEntities);

const contentPage = type({
  title: { rendered: textWithEntities },
  content: { rendered: "string" },
});

const aboutPage = type({
  acf: {
    about_us_title: "string",
    about_us_text_left: "string",
    about_us_text_right: "string",
  },
});

export async function findContentPage(slug: string) {
  "use cache";
  cacheLife("default");

  const matches = contentPage.array().assert(await readWordpressPages(slug, "title,content"));
  return matches.at(0);
}

export async function readAboutPage() {
  "use cache";
  cacheLife("default");

  const matches = aboutPage.array().assert(await readWordpressPages("o-nas", "acf"));
  const page = matches.at(0);
  if (!page) {
    throw new Error("WordPress has no o-nas page");
  }
  return page.acf;
}

async function readWordpressPages(slug: string, fields: string) {
  const path = `/wp-json/wp/v2/pages?slug=${encodeURIComponent(slug)}&_fields=${fields}`;
  const response = await getFromWordpress(path);
  if (!response.ok) {
    throw new Error(`WordPress ${path} responded with ${response.status}`);
  }
  const pages: unknown = await response.json();
  return pages;
}

export function cleanPageHtml(wordpressHtml: string, siteUrl: string, pageTitle: string) {
  const withoutScripts = withReturnsLinkInsteadOfScripts(wordpressHtml);
  const withoutTopHeading = withoutScripts.replace(/<h1[\s\S]*?<\/h1>/g, "");
  const withoutTitle = withoutRepeatedTitle(withoutTopHeading, pageTitle);
  const withLedes = sentenceHeadingsAsParagraphs(withoutTitle);
  const withOwnImages = withoutHotlinkedImages(withLedes, siteUrl);
  const withWholeLists = withoutEmptyItemsAndSplitLists(withOwnImages);
  const withChapterHeadings = boldChapterTitlesAsHeadings(withWholeLists);
  const withChapters = withChapterIds(withChapterHeadings);
  const withSteps = withStepNumbers(withChapters);
  const cleanHtml = cleanArticleHtml(withSteps, siteUrl);
  return withLocalPageLinks(cleanHtml, siteUrl);
}

export type Chapter = { id: string; title: string };

export type LogoFormat = { name: string; widthCm: number; heightCm: number };

export function chapterList(cleanHtml: string) {
  const chapters: Chapter[] = [];
  for (const heading of cleanHtml.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)) {
    const [, id, titleHtml] = heading;
    const title = textOf(titleHtml).trim();
    const titleWithoutNumber = title.replace(CHAPTER_NUMBER_PREFIX, "");
    chapters.push({ id, title: sentenceCase(titleWithoutNumber) });
  }
  return chapters;
}

export function logoFormats(pageHtml: string) {
  const formats: LogoFormat[] = [];
  const [, ...sectionsStartingWithHeading] = pageHtml.split("<h3");
  for (const section of sectionsStartingWithHeading) {
    const size = section.match(SIZE_IN_CENTIMETRES);
    if (!size) {
      continue;
    }
    const headingStart = section.indexOf(">") + 1;
    const headingEnd = section.indexOf("</h3>");
    const name = textOf(section.slice(headingStart, headingEnd)).trim();
    formats.push({ name, widthCm: Number(size[1]), heightCm: Number(size[2]) });
  }
  return formats;
}

export function claimFormUrl(pageHtml: string) {
  const link = pageHtml.match(CLAIM_FORM_LINK);
  if (!link) {
    return null;
  }
  return link[1];
}

function boldChapterTitlesAsHeadings(html: string) {
  return html.replace(BOLD_ONLY_PARAGRAPH, (paragraph, boldHtml: string) => {
    const title = textOf(boldHtml).replace(/\s+/g, " ").trim();
    if (!title.startsWith(CHAPTER_WORD)) {
      return paragraph;
    }
    return `<h2>${title}</h2>`;
  });
}

function withChapterIds(html: string) {
  let chapterNumber = 0;
  return html.replace(/<h2[^>]*>/g, () => {
    chapterNumber += 1;
    return `<h2 id="rozdzial-${chapterNumber}">`;
  });
}

function withStepNumbers(html: string) {
  return html.replace(
    NUMBERED_STEP_HEADING,
    '<h3 class="step-heading"><span class="step-number">$1</span><span>$2</span></h3>',
  );
}

function sentenceCase(title: string) {
  return title.charAt(0).toUpperCase() + title.slice(1).toLowerCase();
}

function withReturnsLinkInsteadOfScripts(html: string) {
  const withReturnsLink = html.replace(RETURNS_WIDGET, RETURNS_SHIPPING_LINK);
  return withReturnsLink.replace(/<script[\s\S]*?<\/script>/g, "");
}

export function withoutRepeatedTitle(html: string, pageTitle: string) {
  const leadingBlock = html.match(LEADING_TEXT_BLOCK);
  if (!leadingBlock) {
    return html;
  }
  const repeatsTitle = lettersOf(leadingBlock[2]) === lettersOf(pageTitle);
  if (!repeatsTitle) {
    return html;
  }
  return html.slice(leadingBlock[0].length);
}

function sentenceHeadingsAsParagraphs(html: string) {
  return html.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/g, (heading, content: string) => {
    const isSentence = textOf(content).trim().endsWith(".");
    if (isSentence) {
      return `<p>${content}</p>`;
    }
    return heading;
  });
}

function withoutHotlinkedImages(html: string, siteUrl: string) {
  return html.replace(/<img[^>]*\ssrc="([^"]*)"[^>]*>/g, (image, source: string) => {
    const isFromShopLibrary = source.startsWith(siteUrl) || source.startsWith(LIVE_SHOP_URL);
    if (isFromShopLibrary) {
      return image;
    }
    return "";
  });
}

function withoutEmptyItemsAndSplitLists(html: string) {
  const withoutEmptyItems = html.replace(/<li>\s*<\/li>/g, "");
  return withoutEmptyItems.replace(/<\/ul>\s*<ul[^>]*>/g, "");
}

function withLocalPageLinks(html: string, siteUrl: string) {
  let localHtml = html;
  for (const shopUrl of [siteUrl, LIVE_SHOP_URL]) {
    for (const slug of LOCAL_PAGE_SLUGS) {
      localHtml = localHtml.replaceAll(`href="${shopUrl}/${slug}/`, `href="/${slug}/`);
      localHtml = localHtml.replaceAll(`href="${shopUrl}/${slug}"`, `href="/${slug}/"`);
    }
  }
  return localHtml;
}

function lettersOf(html: string) {
  return textOf(html).toLowerCase().replace(/[^\p{L}]/gu, "");
}

function textOf(html: string) {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ""));
}
