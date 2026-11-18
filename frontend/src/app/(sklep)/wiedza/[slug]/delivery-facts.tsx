import { company } from "@/lib/company";

const facts = [
  { figure: "48 h", detail: "Na\u00a0wysyłkę zamówienia złożonego w\u00a0dzień roboczy" },
  { figure: "1–3 dni", detail: "Przewóz, zależnie od\u00a0wybranego przewoźnika" },
  { figure: "0 zł", detail: `Dostawa przy zamówieniu od\u00a0${company.freeShippingFrom}` },
];

export function DeliveryFacts() {
  return (
    <dl className="mt-5 grid gap-3 sm:grid-cols-3 *:reveal">
      {facts.map((fact) => (
        <div key={fact.figure} className="border-t-4 border-ink pt-2">
          <dt className="text-figure">{fact.figure}</dt>
          <dd>{fact.detail}</dd>
        </div>
      ))}
    </dl>
  );
}
