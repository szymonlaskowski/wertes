import type { ReactNode } from "react";
import { Button } from "@/components/button";
import { company } from "@/lib/company";

export function ReturnStart({ formUrl }: { formUrl: string }) {
  return (
    <ClaimPanel
      title="14 dni"
      lede="Tyle masz na zwrot bez podania przyczyny, licząc od odbioru przesyłki."
      buttonLabel="Zgłoś zwrot"
      formUrl={formUrl}
    >
      <address className="mt-4 not-italic">
        <span className="block font-semibold">Adres do zwrotu</span>
        {company.name}, magazyn
        <br />
        {company.address}
      </address>
    </ClaimPanel>
  );
}

export function ComplaintStart({ formUrl }: { formUrl: string }) {
  return (
    <ClaimPanel
      title="Najpierw formularz"
      lede="Dołącz zdjęcia wady. Nie odsyłaj towaru, zanim nie odpowiemy na zgłoszenie."
      buttonLabel="Zgłoś reklamację"
      formUrl={formUrl}
    />
  );
}

type ClaimPanelProps = { title: string; lede: string; buttonLabel: string; formUrl: string; children?: ReactNode };

function ClaimPanel({ title, lede, buttonLabel, formUrl, children }: ClaimPanelProps) {
  return (
    <section aria-label={buttonLabel} className="chamfer-tile bg-ink text-paper">
      <div aria-hidden className="hazard-tape h-1" />
      <div className="p-3">
        <p className="text-title text-accent">{title}</p>
        <p className="mt-2">{lede}</p>
        <div className="mt-4">
          <Button variant="accent" onInk href={formUrl}>
            {buttonLabel}
          </Button>
        </div>
        {children}
      </div>
    </section>
  );
}
