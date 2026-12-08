export function NormPlate({ norm }: { norm: string }) {
  return (
    <span className="inline-block bg-ink px-1 text-small font-medium whitespace-nowrap text-accent tabular-nums">
      {norm}
    </span>
  );
}
