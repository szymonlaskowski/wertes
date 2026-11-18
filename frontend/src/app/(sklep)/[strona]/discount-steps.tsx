import { company } from "@/lib/company";

export function DiscountSteps() {
  return (
    <section aria-labelledby="progi-rabatu">
      <h2 id="progi-rabatu" className="sr-only">
        Progi rabatu
      </h2>
      <dl className="grid grid-cols-2 items-end gap-1">
        {company.bulkDiscounts.map((discount) => (
          <div
            key={discount.code}
            className="flex min-h-24 flex-col justify-between chamfer-tile bg-surface p-2 last:min-h-36 md:p-3"
          >
            <dt className="font-semibold">Koszyk od&nbsp;{discount.from}</dt>
            <dd>
              <span className="block text-title">{discount.percent}</span>
              <span className="mt-1 block">
                z&nbsp;kodem <b className="font-semibold">{discount.code}</b>
              </span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-small text-mute">Kod wpisujesz w&nbsp;kasie, w&nbsp;polu „Kod rabatowy”.</p>
    </section>
  );
}
