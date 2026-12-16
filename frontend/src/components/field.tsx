import type { ReactNode } from "react";

const inputBaseClassName =
  "w-full px-2 py-1 text-body text-ink outline-none placeholder:text-mute focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink aria-invalid:outline-2 aria-invalid:-outline-offset-2 aria-invalid:outline-ink";

export const inputClassName = `${inputBaseClassName} bg-surface`;

export const inputOnSurfaceClassName = `${inputBaseClassName} bg-paper`;

const checkMarkBaseClassName =
  "size-2 shrink-0 cursor-pointer appearance-none border-2 border-mute bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed";

export const checkMarkClassName = `${checkMarkBaseClassName} checked:border-ink checked:bg-ink focus-visible:outline-ink`;

export const checkMarkOnInkClassName = `${checkMarkBaseClassName} checked:border-accent checked:bg-accent focus-visible:outline-accent`;

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="grid content-start gap-0.5">
      <span className="text-small font-semibold">{label}</span>
      {children}
      {error !== undefined && <span className="text-small font-semibold">{error}</span>}
    </label>
  );
}
