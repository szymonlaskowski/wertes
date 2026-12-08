import { type } from "arktype";
import { decodeHtmlEntities } from "./html-entities";

export type PackagingFacts = {
  ean: string | null;
  priceAppliesTo: string | null;
  smallPackage: string | null;
  cartonQuantity: string | null;
};
export type VariantExtras = { variationId: number; ean: string | null; nextDelivery: string | null };
export type ProductDocument = { name: string; url: string };
export type ResponsibleParty = { role: string; rows: { label: string; value: string }[] };
export type LinkedVariant = { url: string; image: string; name: string };
export type RatedNorm = { norm: string; explanation: string | null };

const PARAMETERS_PARAGRAPH = /product-params__content">\s*<p>([\s\S]*?)<\/p>/;

export function parsePackagingFacts(productPageHtml: string): PackagingFacts {
  const lines = parameterLines(productPageHtml);
  return {
    ean: valueAfter(lines, "EAN "),
    priceAppliesTo: valueAfter(lines, "Cena dotyczy 1: "),
    smallPackage: wholeNumber(valueAfter(lines, "Małe opakowanie: ")),
    cartonQuantity: wholeNumber(valueAfter(lines, "Ilość w kartonie: ")),
  };
}

function parameterLines(productPageHtml: string) {
  const paragraph = productPageHtml.match(PARAMETERS_PARAGRAPH);
  if (!paragraph) {
    return [];
  }
  const lines: string[] = [];
  for (const line of paragraph[1].split(/<br\s*\/?>/)) {
    lines.push(decodeHtmlEntities(line.trim()));
  }
  return lines;
}

function valueAfter(lines: string[], label: string) {
  const line = lines.find((candidate) => candidate.startsWith(label));
  if (line === undefined) {
    return null;
  }
  const value = line.slice(label.length).trim();
  if (value === "") {
    return null;
  }
  return value;
}

function wholeNumber(decimal: string | null) {
  if (decimal === null) {
    return null;
  }
  return String(Number(decimal));
}

const variationsJson = type({
  variation_id: "number",
  "ean?": "string",
  "next_delivery_date?": "string",
}).array();

export function parseVariantExtras(productPageHtml: string): VariantExtras[] {
  const attribute = productPageHtml.match(/data-product_variations="([^"]*)"/);
  const variationsLoadLater = !attribute || attribute[1] === "false";
  if (variationsLoadLater) {
    return [];
  }
  const variations = variationsJson.assert(JSON.parse(decodeHtmlEntities(attribute[1])));
  return variations.map((variation) => ({
    variationId: variation.variation_id,
    ean: customFieldValue(variation.ean),
    nextDelivery: deliveryDate(customFieldValue(variation.next_delivery_date)),
  }));
}

export function parseNextDelivery(productPageHtml: string) {
  const field = productPageHtml.match(/woocommerce_custom_field">Data następnej dostawy:[\s\S]*?<\/div>/);
  if (!field) {
    return null;
  }
  return deliveryDate(customFieldValue(field[0]));
}

const COMPACT_DATE = /^(\d{4})(\d{2})(\d{2})$/;

function deliveryDate(storedDate: string | null) {
  if (storedDate === null) {
    return null;
  }
  const compact = storedDate.match(COMPACT_DATE);
  if (!compact) {
    return storedDate;
  }
  const [, year, month, day] = compact;
  return `${day}.${month}.${year}`;
}

function customFieldValue(fieldHtml: string | undefined) {
  if (fieldHtml === undefined) {
    return null;
  }
  const value = fieldHtml.match(/<span>([^<]*)<\/span>/);
  if (!value) {
    return null;
  }
  const text = decodeHtmlEntities(value[1]).trim();
  if (text === "") {
    return null;
  }
  return text;
}

export function parseDocuments(productPageHtml: string): ProductDocument[] {
  const section = sectionStartingAt(productPageHtml, "product-download-files__title");
  if (section === null) {
    return [];
  }
  const documents: ProductDocument[] = [];
  for (const [, url] of section.matchAll(/product-download-files__item-file[^>]*href="([^"]+)"/g)) {
    documents.push({ name: documentName(url), url });
  }
  return documents;
}

function documentName(url: string) {
  const fileName = decodePercentEscapes(url.slice(url.lastIndexOf("/") + 1));
  const withoutExtension = fileName.replace(/\.[a-z0-9]+$/i, "");
  return withoutExtension.replaceAll(/[-_]+/g, " ");
}

export function parseResponsibleParties(productPageHtml: string): ResponsibleParty[] {
  const section = sectionStartingAt(productPageHtml, 'id="gpsr"');
  if (section === null) {
    return [];
  }
  const parties: ResponsibleParty[] = [];
  const partyBlocks = section.split("<h3>").slice(1);
  for (const block of partyBlocks) {
    const role = decodeHtmlEntities(block.slice(0, block.indexOf("</h3>")).trim());
    parties.push({ role, rows: responsiblePartyRows(block) });
  }
  return parties;
}

function responsiblePartyRows(partyBlock: string) {
  const rows: ResponsibleParty["rows"] = [];
  for (const [, label, value] of partyBlock.matchAll(/wertes-gpsr__row">([^<]*?):?\s*<strong>([^<]*)<\/strong>/g)) {
    rows.push({ label: decodeHtmlEntities(label.trim()), value: decodeHtmlEntities(value.trim()) });
  }
  return rows;
}

export function parseRatedNorms(productPageHtml: string): RatedNorm[] {
  const ratedNorms: RatedNorm[] = [];
  for (const itemHtml of rawpolInfoListItems(productPageHtml, "Normy")) {
    const [normHtml, explanationHtml] = itemHtml.split("<small>");
    const norm = decodeHtmlEntities(normHtml.trim());
    if (explanationHtml === undefined) {
      ratedNorms.push({ norm, explanation: null });
      continue;
    }
    const explanation = withoutParentheses(explanationHtml.replace("</small>", "").trim());
    ratedNorms.push({ norm, explanation: decodeHtmlEntities(explanation) });
  }
  return ratedNorms;
}

function withoutParentheses(text: string) {
  const isWrappedInParentheses = text.startsWith("(") && text.endsWith(")");
  if (!isWrappedInParentheses) {
    return text;
  }
  return text.slice(1, -1);
}

export function parseProductProperties(productPageHtml: string) {
  const properties: string[] = [];
  for (const itemHtml of rawpolInfoListItems(productPageHtml, "Właściwości produktu")) {
    properties.push(decodeHtmlEntities(itemHtml.trim()));
  }
  return properties;
}

function rawpolInfoListItems(productPageHtml: string, listTitle: string) {
  const infoStart = productPageHtml.indexOf('class="rawpol-info"');
  if (infoStart === -1) {
    return [];
  }
  const infoEnd = productPageHtml.indexOf("</div>", infoStart);
  if (infoEnd === -1) {
    return [];
  }
  const infoHtml = productPageHtml.slice(infoStart, infoEnd);
  const titleStart = infoHtml.indexOf(`>${listTitle}</p>`);
  if (titleStart === -1) {
    return [];
  }
  const listEnd = infoHtml.indexOf("</ul>", titleStart);
  if (listEnd === -1) {
    return [];
  }
  const listHtml = infoHtml.slice(titleStart, listEnd);
  const items: string[] = [];
  for (const [, itemHtml] of listHtml.matchAll(/<li>([\s\S]*?)<\/li>/g)) {
    items.push(itemHtml);
  }
  return items;
}

export function parseSizeChartImage(productPageHtml: string) {
  const image = productPageHtml.match(/<img src="(https:\/\/assets\.rawpol\.com\/sizetables\/[^"]+)"/);
  if (!image) {
    return null;
  }
  return decodeHtmlEntities(image[1]);
}

export function parseLinkedVariants(productPageHtml: string): LinkedVariant[] {
  const section = sectionStartingAt(productPageHtml, "Zobacz inne warianty</h2>");
  if (section === null) {
    return [];
  }
  const variants: LinkedVariant[] = [];
  for (const [, url, image] of section.matchAll(/<a class="d-block" href="([^"]+)">[\s\S]*?<img[^>]*src="([^"]+)"/g)) {
    const name = nameFromProductUrl(url);
    if (name !== null) {
      variants.push({ url, image, name });
    }
  }
  return variants;
}

function nameFromProductUrl(url: string) {
  const pathSegments = new URL(url).pathname.split("/").filter((segment) => segment !== "");
  const slug = pathSegments.at(-1);
  if (slug === undefined) {
    return null;
  }
  const words = decodePercentEscapes(slug).replaceAll("-", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function sectionStartingAt(productPageHtml: string, marker: string) {
  const sectionStart = productPageHtml.indexOf(marker);
  if (sectionStart === -1) {
    return null;
  }
  const sectionEnd = productPageHtml.indexOf("</section>", sectionStart);
  if (sectionEnd === -1) {
    return null;
  }
  return productPageHtml.slice(sectionStart, sectionEnd);
}

function decodePercentEscapes(urlPart: string) {
  try {
    return decodeURIComponent(urlPart);
  } catch {
    return urlPart;
  }
}
