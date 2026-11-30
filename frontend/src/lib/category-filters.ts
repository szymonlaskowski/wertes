import { categoryPagePath } from "@/lib/catalog-paths";
import type { AttributeFilter, AttributeTerm, AttributeTermCount, ProductFilters, ProductSort } from "@/lib/store-api";
import { compareSizes } from "@/lib/variations";

const MAX_VALUES_PER_FILTER = 20;
const TERM_SLUG = /^[a-z0-9-]{1,80}$/;

export const CATEGORY_FILTERS = [
  { param: "producent", taxonomy: "pa_marka", title: "Producenci" },
  { param: "rozmiar", taxonomy: "pa_rozmiar", title: "Rozmiar" },
  { param: "kolor", taxonomy: "pa_kolor", title: "Kolor" },
  { param: "plec", taxonomy: "pa_plec", title: "Płeć" },
  { param: "przeznaczenie", taxonomy: "pa_przeznaczenie", title: "Przeznaczenie" },
  { param: "norma", taxonomy: "pa_normy", title: "Normy" },
  { param: "parametr-normy", taxonomy: "pa_parametry_norm", title: "Parametry norm" },
] as const;

export type CategoryFilter = (typeof CATEGORY_FILTERS)[number];
export type FilterParam = CategoryFilter["param"];

export const SORT_OPTIONS = [
  { param: "najczesciej-kupowane", label: "najczęściej kupowane", sort: { orderby: "popularity", order: "desc" } },
  { param: "najnowsze", label: "najnowsze", sort: { orderby: "date", order: "desc" } },
  { param: "najtansze", label: "najtańsze", sort: { orderby: "price", order: "asc" } },
  { param: "najdrozsze", label: "najdroższe", sort: { orderby: "price", order: "desc" } },
] as const satisfies { param: string; label: string; sort: ProductSort }[];

export type SortOption = (typeof SORT_OPTIONS)[number];
export const DEFAULT_SORT = SORT_OPTIONS[0];

const IN_STOCK_PARAM = "dostepne";
const IN_STOCK_VALUE = "tak";
export const PRICE_FROM_PARAM = "cena-od";
export const PRICE_TO_PARAM = "cena-do";

export type PriceRange = ProductFilters["price"];
export type CategoryView = {
  selected: Record<FilterParam, string[]>;
  inStockOnly: boolean;
  price: PriceRange;
  sort: SortOption;
};

const NO_SELECTED_VALUES: Record<FilterParam, string[]> = {
  producent: [],
  rozmiar: [],
  kolor: [],
  plec: [],
  przeznaczenie: [],
  norma: [],
  "parametr-normy": [],
};

type SearchParams = Record<string, string | string[] | undefined>;

export function readCategoryView(searchParams: SearchParams): CategoryView {
  return {
    selected: {
      producent: readSlugs(searchParams.producent),
      rozmiar: readSlugs(searchParams.rozmiar),
      kolor: readSlugs(searchParams.kolor),
      plec: readSlugs(searchParams.plec),
      przeznaczenie: readSlugs(searchParams.przeznaczenie),
      norma: readSlugs(searchParams.norma),
      "parametr-normy": readSlugs(searchParams["parametr-normy"]),
    },
    inStockOnly: searchParams[IN_STOCK_PARAM] === IN_STOCK_VALUE,
    price: { fromZloty: readZloty(searchParams[PRICE_FROM_PARAM]), toZloty: readZloty(searchParams[PRICE_TO_PARAM]) },
    sort: readSort(searchParams.sortuj),
  };
}

export function readCategoryViewFromQuery(query: string) {
  const searchParams: SearchParams = {};
  for (const [name, value] of new URLSearchParams(query)) {
    const earlierValues = searchParams[name];
    if (earlierValues === undefined) {
      searchParams[name] = value;
    } else if (typeof earlierValues === "string") {
      searchParams[name] = [earlierValues, value];
    } else {
      searchParams[name] = [...earlierValues, value];
    }
  }
  return readCategoryView(searchParams);
}

function readZloty(value: string | string[] | undefined) {
  if (typeof value !== "string" || value === "") {
    return null;
  }
  const zloty = Number(value);
  const isWholePositiveAmount = Number.isInteger(zloty) && zloty > 0;
  if (!isWholePositiveAmount) {
    return null;
  }
  return zloty;
}

function readSlugs(value: string | string[] | undefined) {
  if (value === undefined) {
    return [];
  }
  const values = typeof value === "string" ? [value] : value;
  const validSlugs = values.filter((slug) => TERM_SLUG.test(slug));
  return [...new Set(validSlugs)].slice(0, MAX_VALUES_PER_FILTER);
}

function readSort(value: string | string[] | undefined) {
  const option = SORT_OPTIONS.find((candidate) => candidate.param === value);
  return option ?? DEFAULT_SORT;
}

export function toAttributeFilters(view: CategoryView) {
  const filters: AttributeFilter[] = [];
  for (const filter of CATEGORY_FILTERS) {
    const slugs = view.selected[filter.param];
    if (slugs.length > 0) {
      filters.push({ taxonomy: filter.taxonomy, slugs });
    }
  }
  return filters;
}

export function toProductFilters(view: CategoryView) {
  return { attributes: toAttributeFilters(view), inStockOnly: view.inStockOnly, price: view.price };
}

export function hasPriceRange(view: CategoryView) {
  return view.price.fromZloty !== null || view.price.toZloty !== null;
}

export function hasSelectedFilters(view: CategoryView) {
  return view.inStockOnly || hasPriceRange(view) || toAttributeFilters(view).length > 0;
}

export function categoryViewUrl(categoryPath: string, view: CategoryView, page: number) {
  const params = viewParams(view);
  const path = categoryPagePath(categoryPath, page);
  const query = params.toString();
  if (query === "") {
    return path;
  }
  return `${path}?${query}`;
}

export function viewParams(view: CategoryView) {
  const params = new URLSearchParams();
  for (const filter of CATEGORY_FILTERS) {
    for (const slug of view.selected[filter.param]) {
      params.append(filter.param, slug);
    }
  }
  if (view.inStockOnly) {
    params.set(IN_STOCK_PARAM, IN_STOCK_VALUE);
  }
  if (view.price.fromZloty !== null) {
    params.set(PRICE_FROM_PARAM, String(view.price.fromZloty));
  }
  if (view.price.toZloty !== null) {
    params.set(PRICE_TO_PARAM, String(view.price.toZloty));
  }
  if (view.sort !== DEFAULT_SORT) {
    params.set("sortuj", view.sort.param);
  }
  return params;
}

export function withToggledValue(view: CategoryView, param: FilterParam, slug: string): CategoryView {
  const current = view.selected[param];
  const next = current.includes(slug) ? current.filter((value) => value !== slug) : [...current, slug];
  return { ...view, selected: { ...view.selected, [param]: next } };
}

export function withToggledInStockOnly(view: CategoryView): CategoryView {
  return { ...view, inStockOnly: !view.inStockOnly };
}

export function withSort(view: CategoryView, sort: SortOption): CategoryView {
  return { ...view, sort };
}

export function withoutPriceRange(view: CategoryView): CategoryView {
  return { ...view, price: { fromZloty: null, toZloty: null } };
}

export function withoutFilters(view: CategoryView): CategoryView {
  return { ...withoutPriceRange(view), selected: NO_SELECTED_VALUES, inStockOnly: false };
}

export type FacetRow = { slug: string; name: string; count: number };

export function facetRows(terms: AttributeTerm[], counts: AttributeTermCount[]) {
  const rows: FacetRow[] = [];
  for (const term of terms) {
    const termCount = counts.find((candidate) => candidate.term === term.id);
    if (termCount && termCount.count > 0) {
      rows.push({ slug: term.slug, name: term.name, count: termCount.count });
    }
  }
  rows.sort((first, second) => second.count - first.count);
  return rows;
}

export function splitFacetRows(filter: CategoryFilter, rows: FacetRow[], visibleCount: number) {
  const visible = rows.slice(0, visibleCount);
  const hidden = rows.slice(visibleCount);
  if (filter.param === "rozmiar") {
    visible.sort((first, second) => compareSizes(first.name, second.name));
    hidden.sort((first, second) => compareSizes(first.name, second.name));
  }
  return { visible, hidden };
}
