import Link from "next/link";
import { BRANDS_SLUG, childrenOf, formatCount } from "@/lib/catalog";
import { toLocalPath } from "@/lib/catalog-paths";
import type { Category } from "@/lib/store-api";

type CategoryTreeProps = { category: Category; categories: Category[]; ancestors: Category[] };

export function CategoryTree({ category, categories, ancestors }: CategoryTreeProps) {
  return (
    <nav aria-label="Kategorie" className="text-small">
      <h2 className="mb-1 text-body font-semibold">Kategorie</h2>
      <AncestorBranch remainingAncestors={ancestors} category={category} categories={categories} />
    </nav>
  );
}

type AncestorBranchProps = { remainingAncestors: Category[]; category: Category; categories: Category[] };

function AncestorBranch({ remainingAncestors, category, categories }: AncestorBranchProps) {
  const [ancestor, ...deeperAncestors] = remainingAncestors;
  if (ancestor === undefined) {
    return <CurrentLevel category={category} categories={categories} />;
  }

  const isParentOfCurrent = deeperAncestors.length === 0;
  let nestedLevel = <AncestorBranch remainingAncestors={deeperAncestors} category={category} categories={categories} />;
  if (isParentOfCurrent) {
    nestedLevel = <CurrentLevel category={category} categories={categories} siblingsFrom={ancestor} />;
  }
  return (
    <ul>
      <li>
        <TreeLink category={ancestor} />
        <div className="pl-1">{nestedLevel}</div>
      </li>
    </ul>
  );
}

type CurrentLevelProps = { category: Category; categories: Category[]; siblingsFrom?: Category };

function CurrentLevel({ category, categories, siblingsFrom }: CurrentLevelProps) {
  let siblings = [category];
  if (siblingsFrom !== undefined) {
    siblings = visibleShelves(childrenOf(categories, siblingsFrom));
  }

  return (
    <ul>
      {siblings.map((sibling) => {
        const isCurrent = sibling.id === category.id;
        if (!isCurrent) {
          return (
            <li key={sibling.id}>
              <TreeLink category={sibling} />
            </li>
          );
        }
        return <CurrentCategoryItem key={sibling.id} category={category} categories={categories} />;
      })}
    </ul>
  );
}

function CurrentCategoryItem({ category, categories }: { category: Category; categories: Category[] }) {
  const children = visibleShelves(childrenOf(categories, category));
  return (
    <li>
      <TreeLink category={category} isCurrent />
      {children.length > 0 && (
        <ul className="pl-1">
          {children.map((child) => (
            <li key={child.id}>
              <TreeLink category={child} />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function visibleShelves(shelves: Category[]) {
  return shelves.filter((shelf) => shelf.count > 0 && shelf.slug !== BRANDS_SLUG);
}

function TreeLink({ category, isCurrent = false }: { category: Category; isCurrent?: boolean }) {
  return (
    <Link
      href={toLocalPath(category.permalink)}
      aria-current={isCurrent ? "page" : undefined}
      className="flex justify-between gap-1 py-0.5 max-md:py-1 aria-[current=page]:bg-accent aria-[current=page]:px-0.5 aria-[current=page]:font-semibold"
    >
      <span className="link-line">{category.name}</span>
      <span className="text-mute tabular-nums">{formatCount(category.count)}</span>
    </Link>
  );
}

export function BackToParentLink({ parent }: { parent: Category | undefined }) {
  if (parent === undefined) {
    return null;
  }

  return (
    <Link href={toLocalPath(parent.permalink)} className="mt-1 inline-block font-semibold max-md:py-1 md:hidden">
      <span aria-hidden="true">← </span>
      <span className="link-line">Wróć do: {parent.name}</span>
    </Link>
  );
}
