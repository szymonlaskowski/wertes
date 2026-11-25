import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/button";
import { FilterPanel, MobileFilters, SelectedFilters } from "@/components/catalog-filters";
import { ProductTile } from "@/components/product-tile";
import { categoryTrail, productCountLabel, readableCategoryDescription } from "@/lib/catalog";
import {
  CATEGORY_FILTERS,
  type CategoryView,
  categoryViewUrl,
  facetRows,
  readCategoryView,
  SORT_OPTIONS,
  toProductFilters,
  withoutFilters,
  withSort,
} from "@/lib/category-filters";
import { categoryPagePath, parseCategorySegments, routeSegments, toLocalPath } from "@/lib/catalog-paths";
import {
  type Category,
  countAttributeTermsInCategory,
  getCategoryDescription,
  listAttributeTerms,
  listCategories,
  listProductsInCategory,
} from "@/lib/store-api";
import { CategoryGuide } from "./category-guide";
import { CategoryHeader } from "./category-header";
import { CategoryTree } from "./category-tree";
import { ContinuousProductList } from "./continuous-product-list";
import { findCategoryYoastHead, yoastMetadata } from "@/lib/yoast";
import { CategoryResultsPlaceholder } from "./loading";

const filterLinkProps = { scroll: false, prefetch: false } as const;

export async function generateStaticParams() {
  const categories = await listCategories();
  const topLevelCategories = categories.filter((category) => category.parent === 0);
  return topLevelCategories.map((category) => ({ path: routeSegments(category.permalink) }));
}

export async function generateMetadata(props: PageProps<"/produkty/[...path]">): Promise<Metadata> {
  const { path } = await props.params;
  const { category, page } = await loadCategory(path);
  const metadata = yoastMetadata(await findCategoryYoastHead(category.id), category.name);
  return { ...metadata, alternates: { canonical: categoryPagePath(toLocalPath(category.permalink), page) } };
}

export default async function CategoryPage(props: PageProps<"/produkty/[...path]">) {
  const { path } = await props.params;
  const { category, categories, page } = await loadCategory(path);
  const ancestors = categoryTrail(categories, category).slice(0, -1);
  const view = readCategoryView(await props.searchParams);
  const descriptionHtml = readableCategoryDescription(await getCategoryDescription(category.id));
  const isFirstPage = page === 1;

  return (
    <main className="page-width pt-3 pb-10">
      <CategoryHeader category={category} categories={categories} ancestors={ancestors} />
      <Suspense fallback={<CategoryResultsPlaceholder />}>
        <CategoryResults category={category} categories={categories} ancestors={ancestors} page={page} view={view} />
      </Suspense>
      {isFirstPage && (
        <Suspense>
          <CategoryGuide category={category} descriptionHtml={descriptionHtml} />
        </Suspense>
      )}
    </main>
  );
}

async function loadCategory(path: string[]) {
  const location = parseCategorySegments(path);
  if (!location) {
    notFound();
  }

  const categories = await listCategories();
  const slug = location.categorySegments.at(-1);
  const category = categories.find((candidate) => candidate.slug === slug);
  if (!category) {
    notFound();
  }

  const canonicalPath = categoryPagePath(toLocalPath(category.permalink), location.page);
  const requestedPath = categoryPagePath(`/produkty/${location.categorySegments.join("/")}/`, location.page);
  if (requestedPath !== canonicalPath) {
    permanentRedirect(canonicalPath);
  }
  return { category, categories, page: location.page };
}

type CategoryResultsProps = {
  category: Category;
  categories: Category[];
  ancestors: Category[];
  page: number;
  view: CategoryView;
};

async function CategoryResults({ category, categories, ancestors, page, view }: CategoryResultsProps) {
  const taxonomies = CATEGORY_FILTERS.map((filter) => filter.taxonomy);
  const [{ products, total, perPage }, termCounts, termLists] = await Promise.all([
    listProductsInCategory(category.id, toProductFilters(view), view.sort.sort, page),
    countAttributeTermsInCategory(category.id, taxonomies),
    Promise.all(CATEGORY_FILTERS.map((filter) => listAttributeTerms(filter.taxonomy))),
  ]);
  const pageIsPastTheEnd = page > 1 && products.length === 0;
  if (pageIsPastTheEnd) {
    notFound();
  }

  const categoryPath = toLocalPath(category.permalink);
  const lastPage = Math.max(1, Math.ceil(total / perPage));
  const viewUrl = (nextView: CategoryView) => categoryViewUrl(categoryPath, nextView, 1);
  const facets = CATEGORY_FILTERS.map((filter, index) => ({
    filter,
    rows: facetRows(termLists[index], termCounts),
  }));

  return (
    <div className="mt-5 grid gap-8 md:grid-cols-[240px_1fr]">
      <div className="min-w-0 md:col-start-2">
        <MobileFilters viewUrl={viewUrl} view={view} facets={facets} total={total} />
        <SelectedFilters viewUrl={viewUrl} view={view} facets={facets} />
        <SortBar categoryPath={categoryPath} view={view} total={total} />
        {page > 1 && (
          <p className="mt-4">
            <Link href={categoryViewUrl(categoryPath, view, page - 1)} className="font-semibold">
              <span className="link-line">Pokaż wcześniejsze produkty</span>
            </Link>
          </p>
        )}
        {products.length === 0 ? (
          <NoMatches categoryPath={categoryPath} view={view} />
        ) : (
          <ContinuousProductList
            key={categoryViewUrl(categoryPath, view, page)}
            categoryId={category.id}
            firstPage={page}
            lastPage={lastPage}
            pageUrls={pageUrlsAfter(page, lastPage, (pageNumber) => categoryViewUrl(categoryPath, view, pageNumber))}
          >
            {products.map((product) => (
              <ProductTile key={product.id} product={product} />
            ))}
          </ContinuousProductList>
        )}
      </div>
      <aside aria-label="Kategorie i filtry" className="grid content-start gap-5 max-md:hidden md:col-start-1 md:row-start-1">
        <CategoryTree category={category} categories={categories} ancestors={ancestors} />
        <FilterPanel viewUrl={viewUrl} view={view} facets={facets} />
      </aside>
    </div>
  );
}

function SortBar({ categoryPath, view, total }: { categoryPath: string; view: CategoryView; total: number }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-small">
      <nav aria-label="Sortowanie" className="flex max-w-full gap-x-2 overflow-x-auto whitespace-nowrap [scrollbar-width:none] max-lg:mask-r-from-85%">
        <span className="py-1 text-mute">Sortuj:</span>
        {SORT_OPTIONS.map((option) => {
          const isActive = option === view.sort;
          return (
            <Link
              key={option.param}
              href={categoryViewUrl(categoryPath, withSort(view, option), 1)}
              {...filterLinkProps}
              aria-current={isActive ? "true" : undefined}
              className={isActive ? "py-1 font-semibold" : "py-1"}
            >
              <span className="link-line">{option.label}</span>
            </Link>
          );
        })}
      </nav>
      <p className="text-mute tabular-nums">{productCountLabel(total)}</p>
    </div>
  );
}

function NoMatches({ categoryPath, view }: { categoryPath: string; view: CategoryView }) {
  return (
    <div className="mt-4">
      <p>Żaden produkt w tej kategorii nie pasuje do wszystkich wybranych filtrów.</p>
      <p className="mt-2">
        <Button variant="secondary" href={categoryViewUrl(categoryPath, withoutFilters(view), 1)}>
          Wyczyść filtry
        </Button>
      </p>
    </div>
  );
}

function pageUrlsAfter(page: number, lastPage: number, pageUrl: (pageNumber: number) => string) {
  const urls: Record<number, string> = {};
  for (let pageNumber = page + 1; pageNumber <= lastPage; pageNumber += 1) {
    urls[pageNumber] = pageUrl(pageNumber);
  }
  return urls;
}
