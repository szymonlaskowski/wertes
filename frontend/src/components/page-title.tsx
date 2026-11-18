import type { ReactNode } from "react";
import { LogoDot } from "@/components/logo-dot";

const WORD_JOINER = "\u2060";

export function PageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="text-title hyphens-auto [hyphenate-limit-chars:12_5_5] motion-safe:animate-line-up">
      {children}
      <span aria-hidden="true" className="whitespace-nowrap">
        {WORD_JOINER}
        <LogoDot />
      </span>
    </h1>
  );
}
