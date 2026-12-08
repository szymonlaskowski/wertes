"use client";

import { archivo } from "./archivo";
import ErrorPage from "./error";
import "./globals.css";

export default function GlobalError(props: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="pl" className={`${archivo.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <ErrorPage {...props} />
      </body>
    </html>
  );
}
