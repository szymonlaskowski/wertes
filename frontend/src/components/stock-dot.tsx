export type StockLevel = "available" | "low" | "out";

export function stockLevelOf(inStock: boolean, lowStockRemaining: number | null): StockLevel {
  if (!inStock) {
    return "out";
  }
  if (lowStockRemaining !== null) {
    return "low";
  }
  return "available";
}

const STOCK_LABELS: Record<StockLevel, string> = {
  available: "Dostępny",
  low: "Mało",
  out: "Brak w magazynie",
};

const DOT_COLOR_CLASS_NAMES: Record<StockLevel, string> = {
  available: "bg-in-stock",
  low: "bg-accent",
  out: "bg-mute",
};

export function StockDot({ level }: { level: StockLevel }) {
  const label = STOCK_LABELS[level];

  return (
    <span title={label} className={`inline-block size-1 shrink-0 rounded-full ${DOT_COLOR_CLASS_NAMES[level]}`}>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function StockStatus({ level }: { level: StockLevel }) {
  return (
    <span className="flex shrink-0 items-center gap-1">
      <span aria-hidden="true" className={`inline-block size-1 rounded-full ${DOT_COLOR_CLASS_NAMES[level]}`} />
      {STOCK_LABELS[level]}
    </span>
  );
}
