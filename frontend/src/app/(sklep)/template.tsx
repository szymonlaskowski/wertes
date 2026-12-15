import { type ReactNode, ViewTransition } from "react";

export default function PageTemplate({ children }: { children: ReactNode }) {
  return (
    <ViewTransition
      enter={{ "variant-switch": "none", default: "page-enter" }}
      exit={{ "variant-switch": "none", default: "page-exit" }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
