type LogoFormat = { name: string; widthCm: number; heightCm: number };

export function LogoFormats({ formats }: { formats: LogoFormat[] }) {
  return (
    <section aria-labelledby="formaty-w-skali" className="@container">
      <h2 id="formaty-w-skali" className="font-semibold">
        Formaty znakowania w&nbsp;jednej skali
      </h2>
      <ul className="mt-3 grid grid-cols-[auto_auto] items-end justify-start gap-x-2 gap-y-4 [--centimetre:min(100cqw/42,12px)]">
        {formats.map((format) => (
          <li key={format.name}>
            <div
              aria-hidden
              className="bg-ink"
              style={{
                width: `calc(${format.widthCm} * var(--centimetre))`,
                height: `calc(${format.heightCm} * var(--centimetre))`,
              }}
            />
            <p className="mt-1 font-semibold">{format.name}</p>
            <p className="text-small text-mute tabular-nums">
              {format.widthCm} × {format.heightCm} cm
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
