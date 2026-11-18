import Link from "next/link";

type ShelfTileProps = { href: string; name: string; detail: string; isCurrent: boolean };

export function ShelfTile({ href, name, detail, isCurrent }: ShelfTileProps) {
  const stateClassName = isCurrent
    ? "bg-ink text-paper focus-visible:outline-accent"
    : "bg-surface mouse:hover:bg-accent focus-visible:outline-ink";

  return (
    <Link
      href={href}
      aria-current={isCurrent ? "page" : undefined}
      className={`block h-full chamfer-control px-2 py-1 focus-visible:outline-2 focus-visible:-outline-offset-4 transition-[background-color,scale] duration-(--duration-reveal) ease-(--ease-out) active:scale-[0.98] motion-reduce:transition-none ${stateClassName}`}
    >
      <span className="block font-semibold">{name}</span>
      <span className="text-small tabular-nums">{detail}</span>
    </Link>
  );
}
