import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/button";
import { CheckSquare, SizeSquareFace } from "@/components/filter-mark";
import { FilterSheet } from "@/components/filter-sheet";
import { MoreSummary } from "@/components/more-summary";
import { formatCount, productCountLabel } from "@/lib/catalog";
import {
  type CategoryFilter,
  type CategoryView,
  type FacetRow,
  hasPriceRange,
  hasSelectedFilters,
  PRICE_FROM_PARAM,
  PRICE_TO_PARAM,
  splitFacetRows,
  withoutFilters,
  withoutPriceRange,
  withToggledInStockOnly,
  withToggledValue,
} from "@/lib/category-filters";

const VISIBLE_FACET_ROWS = 8;
const VISIBLE_SIZES = 12;
const FACETS_OPEN_BY_DEFAULT = 3;

const BASE_FOR_RELATIVE_URLS = "https://wertes.pl";

const filterLinkProps = { scroll: false, prefetch: false } as const;

export type ViewUrl = (view: CategoryView) => string;

export type FacetGroup = { filter: CategoryFilter; rows: FacetRow[] };

type FilterPanelProps = {
  viewUrl: ViewUrl;
  view: CategoryView;
  facets: FacetGroup[];
};

export function FilterPanel({ viewUrl, view, facets }: FilterPanelProps) {
  const facetsWithRows = facets.filter(({ rows }) => rows.length > 0);
  return (
    <div className="grid content-start gap-5">
      <InStockOnlyToggle viewUrl={viewUrl} view={view} />
      {facetsWithRows.map(({ filter, rows }, index) => (
        <Facet
          key={filter.param}
          filter={filter}
          rows={rows}
          viewUrl={viewUrl}
          view={view}
          isOpenByDefault={index < FACETS_OPEN_BY_DEFAULT}
        />
      ))}
      <PriceRangeFilter viewUrl={viewUrl} view={view} />
    </div>
  );
}

export function MobileFilters({ viewUrl, view, facets, total }: FilterPanelProps & { total: number }) {
  const selectedCount = selectedFilterChips(viewUrl, view, facets).length;
  let clearHref: string | null = null;
  if (hasSelectedFilters(view)) {
    clearHref = viewUrl(withoutFilters(view));
  }
  return (
    <FilterSheet selectedCount={selectedCount} resultLabel={productCountLabel(total)} clearHref={clearHref}>
      <FilterPanel viewUrl={viewUrl} view={view} facets={facets} />
    </FilterSheet>
  );
}

type FacetProps = { filter: CategoryFilter; rows: FacetRow[]; viewUrl: ViewUrl; view: CategoryView };

function Facet({ filter, rows, viewUrl, view, isOpenByDefault }: FacetProps & { isOpenByDefault: boolean }) {
  const isSizeFacet = isSizeFilter(filter);
  const visibleCount = isSizeFacet ? VISIBLE_SIZES : VISIBLE_FACET_ROWS;
  const { visible, hidden } = splitFacetRows(filter, rows, visibleCount);
  const selectedSlugs = view.selected[filter.param];
  const selectedRowIsHidden = hidden.some((row) => selectedSlugs.includes(row.slug));
  const FacetRows = isSizeFacet ? SizeSquares : CheckRows;
  const hasSelection = selectedSlugs.length > 0;

  return (
    <details open={isOpenByDefault || hasSelection} className="group/facet">
      <FacetSummary>
        {filter.title}
        {hasSelection && <span className="text-mute"> ({selectedSlugs.length})</span>}
      </FacetSummary>
      <FacetRows filter={filter} rows={visible} viewUrl={viewUrl} view={view} />
      {hidden.length > 0 && (
        <details open={selectedRowIsHidden} className="mt-1">
          <MoreSummary label={`Pozostałe, ${hidden.length}`} />
          <FacetRows filter={filter} rows={hidden} viewUrl={viewUrl} view={view} />
        </details>
      )}
    </details>
  );
}

function CheckRows({ filter, rows, viewUrl, view }: FacetProps) {
  return (
    <ul>
      {rows.map((row) => {
        const isSelected = view.selected[filter.param].includes(row.slug);
        const toggledView = withToggledValue(view, filter.param, row.slug);
        return (
          <li key={row.slug}>
            <Link
              href={viewUrl(toggledView)}
              {...filterLinkProps}
              aria-current={isSelected ? "true" : undefined}
              className="flex items-center justify-between gap-1 touch:py-1"
            >
              <span className="flex items-center gap-1">
                <CheckSquare isChecked={isSelected} />
                <span className="link-line">{row.name}</span>
              </span>
              <span className="text-mute tabular-nums">{formatCount(row.count)}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function PriceRangeFilter({ viewUrl, view }: { viewUrl: ViewUrl; view: CategoryView }) {
  const urlWithoutPrice = new URL(viewUrl(withoutPriceRange(view)), BASE_FOR_RELATIVE_URLS);

  return (
    <details open={hasPriceRange(view)} className="group/facet">
      <FacetSummary>Cena brutto</FacetSummary>
      <form action={urlWithoutPrice.pathname} method="get" className="flex items-end gap-1">
        {[...urlWithoutPrice.searchParams].map(([name, value]) => (
          <input key={`${name}-${value}`} type="hidden" name={name} value={value} />
        ))}
        <PriceInput label="od, zł" name={PRICE_FROM_PARAM} zloty={view.price.fromZloty} />
        <PriceInput label="do, zł" name={PRICE_TO_PARAM} zloty={view.price.toZloty} />
        <Button variant="secondary" type="submit">
          Pokaż
        </Button>
      </form>
    </details>
  );
}

function FacetSummary({ children }: { children: ReactNode }) {
  return (
    <summary className="mb-1 flex cursor-pointer list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">
      <h2>{children}</h2>
      <span aria-hidden="true" className="transition-transform group-open/facet:rotate-180 motion-reduce:transition-none">
        ▾
      </span>
    </summary>
  );
}

function PriceInput({ label, name, zloty }: { label: string; name: string; zloty: number | null }) {
  let defaultValue: number | undefined;
  if (zloty !== null) {
    defaultValue = zloty;
  }
  return (
    <label className="grid flex-1 text-small">
      {label}
      <input
        name={name}
        type="number"
        min={1}
        step={1}
        inputMode="numeric"
        defaultValue={defaultValue}
        className="h-5 w-full bg-surface px-1 text-body tabular-nums focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
      />
    </label>
  );
}

function InStockOnlyToggle({ viewUrl, view }: { viewUrl: ViewUrl; view: CategoryView }) {
  return (
    <Link
      href={viewUrl(withToggledInStockOnly(view))}
      {...filterLinkProps}
      aria-current={view.inStockOnly ? "true" : undefined}
      className="flex items-center gap-1 font-semibold touch:py-1"
    >
      <CheckSquare isChecked={view.inStockOnly} />
      <span className="link-line">Tylko dostępne</span>
    </Link>
  );
}

function SizeSquares({ filter, rows, viewUrl, view }: FacetProps) {
  return (
    <ul className="flex flex-wrap gap-1">
      {rows.map((row) => {
        const isSelected = view.selected[filter.param].includes(row.slug);
        const toggledView = withToggledValue(view, filter.param, row.slug);
        return (
          <li key={row.slug}>
            <Link
              href={viewUrl(toggledView)}
              {...filterLinkProps}
              aria-current={isSelected ? "true" : undefined}
              title={productCountLabel(row.count)}
              className="block"
            >
              <SizeSquareFace isSelected={isSelected}>{row.name}</SizeSquareFace>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

type SelectedFiltersProps = {
  viewUrl: ViewUrl;
  view: CategoryView;
  facets: FacetGroup[];
};

export function SelectedFilters({ viewUrl, view, facets }: SelectedFiltersProps) {
  if (!hasSelectedFilters(view)) {
    return null;
  }

  const chips = selectedFilterChips(viewUrl, view, facets);

  return (
    <ul aria-label="Wybrane filtry" className="mb-3 flex flex-wrap items-center gap-1">
      {chips.map((chip) => (
        <li key={chip.key}>
          <Link
            href={chip.href}
            {...filterLinkProps}
            className="inline-flex items-center gap-1 bg-ink px-1.5 py-0.5 text-small text-paper transition-colors duration-(--duration-reveal) ease-(--ease-out) mouse:hover:bg-accent mouse:hover:text-ink motion-reduce:transition-none"
          >
            <span className="sr-only">Usuń filtr: </span>
            {chip.label}
            <span aria-hidden="true">×</span>
          </Link>
        </li>
      ))}
      <li>
        <Link
          href={viewUrl(withoutFilters(view))}
          {...filterLinkProps}
          className="px-1 text-small"
        >
          <span className="link-line">Wyczyść filtry</span>
        </Link>
      </li>
    </ul>
  );
}

function selectedFilterChips(viewUrl: ViewUrl, view: CategoryView, facets: FacetGroup[]) {
  const chips: { key: string; label: string; href: string }[] = [];
  if (view.inStockOnly) {
    chips.push({
      key: "dostepne",
      label: "Tylko dostępne",
      href: viewUrl(withToggledInStockOnly(view)),
    });
  }
  if (hasPriceRange(view)) {
    chips.push({
      key: "cena",
      label: priceRangeLabel(view),
      href: viewUrl(withoutPriceRange(view)),
    });
  }
  for (const { filter, rows } of facets) {
    for (const slug of view.selected[filter.param]) {
      const viewWithoutValue = withToggledValue(view, filter.param, slug);
      chips.push({
        key: `${filter.param}-${slug}`,
        label: chipLabel(filter, rows, slug),
        href: viewUrl(viewWithoutValue),
      });
    }
  }
  return chips;
}

function chipLabel(filter: CategoryFilter, rows: FacetRow[], slug: string) {
  const matchingRow = rows.find((row) => row.slug === slug);
  let name = slug;
  if (matchingRow) {
    name = matchingRow.name;
  }
  if (isSizeFilter(filter)) {
    return `Rozmiar ${name}`;
  }
  return name;
}

function isSizeFilter(filter: CategoryFilter) {
  return filter.param === "rozmiar";
}

function priceRangeLabel(view: CategoryView) {
  const { fromZloty, toZloty } = view.price;
  if (fromZloty !== null && toZloty !== null) {
    return `${fromZloty}–${toZloty} zł`;
  }
  if (fromZloty !== null) {
    return `od ${fromZloty} zł`;
  }
  return `do ${toZloty} zł`;
}

