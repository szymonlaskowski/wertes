const GENERAL_SIZE_CHARTS_PATH = "/tabele-rozmiarow/";
const POPOVER_ID = "tabela-rozmiarow-produktu";

export function SizeChartLink({ productChartImage }: { productChartImage: string | null }) {
  if (productChartImage === null) {
    return (
      <a href={GENERAL_SIZE_CHARTS_PATH} className="-mt-2 self-start text-small link-line">
        Tabele rozmiarów
      </a>
    );
  }

  return (
    <>
      <button type="button" popoverTarget={POPOVER_ID} className="-mt-2 self-start text-small link-line">
        Tabela rozmiarów tego produktu
      </button>
      <div
        id={POPOVER_ID}
        popover="auto"
        aria-label="Tabela rozmiarów"
        className="m-auto max-h-[90dvh] max-w-[min(64rem,95vw)] overflow-auto bg-paper p-2 backdrop:bg-ink/60"
      >
        <button
          type="button"
          popoverTarget={POPOVER_ID}
          popoverTargetAction="hide"
          className="mb-1 ml-auto block font-semibold link-line"
        >
          Zamknij
        </button>
        <img src={productChartImage} alt="Tabela rozmiarów tego produktu" loading="lazy" className="w-full" />
      </div>
    </>
  );
}
