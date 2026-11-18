import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/page-title";
import { SIZE_TABLES } from "@/lib/wordpress-pages";

export const metadata: Metadata = { title: "Tabele rozmiarów" };

export default function SizeTablesPage() {
  return (
    <main className="page-width pt-3 pb-10">
      <PageTitle>Tabele rozmiarów</PageTitle>
      <p className="mt-1 text-mute">Każdy producent szyje inaczej. Wybierz markę z&nbsp;etykiety produktu.</p>
      <nav aria-label="Producenci" className="mt-5">
        <ul className="grid gap-1 md:grid-cols-3">
          {SIZE_TABLES.map((table) => (
            <li key={table.slug}>
              <Link
                href={`/${table.slug}/`}
                className="flex min-h-24 flex-col justify-between chamfer-tile bg-surface p-3 transition-[background-color,scale] duration-(--duration-reveal) ease-(--ease-out) mouse:hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ink active:scale-[0.98] motion-reduce:transition-none md:min-h-36"
              >
                <span className="text-title">{table.brand}</span>
                <span>
                  <span className="block">{table.covers}</span>
                  <span className="mt-1 block font-semibold">Otwórz tabelę</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
