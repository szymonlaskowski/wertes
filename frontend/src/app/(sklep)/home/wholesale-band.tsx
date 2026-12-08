import { Button } from "@/components/button";
import { company } from "@/lib/company";

const offers = [
  { title: "Faktura", detail: "Faktura VAT na\u00a0firmę do\u00a0każdego zamówienia" },
  { title: "Dostawa", detail: `Darmowa od\u00a0${company.freeShippingFrom}` },
  { title: "Znakowanie", detail: "Logo firmy na\u00a0odzieży: haft, nadruk DTF i\u00a0DTG" },
  { title: "Doradztwo", detail: "Telefon odbiera osoba, która zna magazyn" },
];

export function WholesaleBand() {
  return (
    <section aria-labelledby="dla-firm" className="bg-ink text-paper">
      <div className="page-width grid gap-x-3 gap-y-5 py-10 xl:grid-cols-4">
        <div className="reveal xl:col-span-2">
          <h2 id="dla-firm" className="text-title md:text-display">
            Ubierzemy całą załogę.
          </h2>
          <p className="mt-3 max-w-lg text-paper/70">
            Kaski, buty i&nbsp;odzież dla całej firmy w&nbsp;jednym zamówieniu, a&nbsp;na kurtkach i&nbsp;kamizelkach
            umieścimy logo twojej firmy.
          </p>
          <p className="mt-4 flex flex-wrap gap-2">
            <Button variant="accent" onInk href={company.phoneHref}>
              Zadzwoń: {company.phone}
            </Button>
            <Button variant="secondary" onInk href={company.emailHref}>
              Napisz: {company.email}
            </Button>
          </p>
        </div>
        <dl className="grid content-end gap-x-3 gap-y-3 sm:grid-cols-2 lg:grid-cols-4 xl:col-span-2 xl:grid-cols-2 *:reveal">
          {offers.map((offer) => (
            <div key={offer.title} className="border-t border-paper/20 pt-1.5">
              <dt className="font-medium text-accent">{offer.title}</dt>
              <dd className="text-paper/70">{offer.detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
