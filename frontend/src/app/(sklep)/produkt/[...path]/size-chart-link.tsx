import Image from "next/image";

const SIZE_CHART_WIDTH = 1600;
const SIZE_CHART_HEIGHT = 1000;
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
        <Image
          src={productChartImage}
          alt="Tabela rozmiarów tego produktu"
          width={SIZE_CHART_WIDTH}
          height={SIZE_CHART_HEIGHT}
          unoptimized
          referrerPolicy="no-referrer"
          className="h-auto w-full"
        />
      </div>
    </>
  );
}
