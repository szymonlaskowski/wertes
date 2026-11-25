"use client";

import { type } from "arktype";
import { type MouseEvent, type ReactNode, useEffect, useEffectEvent, useRef, useState, useTransition } from "react";
import { loadMoreProducts } from "./load-more-products";

type ContinuousProductListProps = {
  categoryId: number;
  firstPage: number;
  lastPage: number;
  pageUrls: Record<number, string>;
  children: ReactNode;
};

const savedPosition = type({ lastLoadedPage: "number.integer", scrollY: "number" });
type SavedPosition = typeof savedPosition.infer;

const LOAD_AHEAD_MARGIN = "800px";

export function ContinuousProductList({ categoryId, firstPage, lastPage, pageUrls, children }: ContinuousProductListProps) {
  const [positionToRestore] = useState(readSavedPosition);
  const [loadedPages, setLoadedPages] = useState<ReactNode[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [isLoading, startLoading] = useTransition();
  const pageBeingLoadedRef = useRef<number | null>(null);
  const hasRestoredPositionRef = useRef(false);
  const loadMoreLinkRef = useRef<HTMLAnchorElement>(null);
  const lastLoadedPage = firstPage + loadedPages.length;
  const hasMorePages = lastLoadedPage < lastPage;

  function loadNextPage() {
    const nextPage = lastLoadedPage + 1;
    const isAlreadyLoading = pageBeingLoadedRef.current !== null;
    if (isAlreadyLoading || nextPage > lastPage) {
      return;
    }
    pageBeingLoadedRef.current = nextPage;
    startLoading(async () => {
      try {
        const tiles = await loadMoreProducts({ categoryId, viewQuery: window.location.search, page: nextPage });
        startLoading(() => {
          setLoadedPages((pages) => [...pages, tiles]);
          setLoadFailed(false);
        });
      } catch {
        startLoading(() => setLoadFailed(true));
      } finally {
        pageBeingLoadedRef.current = null;
      }
    });
  }

  const continueRestoring = useEffectEvent(() => {
    if (positionToRestore === null || hasRestoredPositionRef.current) {
      return;
    }
    if (lastLoadedPage < positionToRestore.lastLoadedPage) {
      loadNextPage();
      return;
    }
    hasRestoredPositionRef.current = true;
    sessionStorage.removeItem(positionKey());
    window.scrollTo(0, positionToRestore.scrollY);
  });

  useEffect(() => {
    continueRestoring();
  }, [lastLoadedPage]);

  const loadWhenLinkComesIntoView = useEffectEvent(() => {
    if (!loadFailed) {
      loadNextPage();
    }
  });

  useEffect(() => {
    const loadMoreLink = loadMoreLinkRef.current;
    if (loadMoreLink === null) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          loadWhenLinkComesIntoView();
        }
      },
      { rootMargin: LOAD_AHEAD_MARGIN },
    );
    observer.observe(loadMoreLink);
    return () => observer.disconnect();
  }, [lastLoadedPage]);

  function loadNextPageInsteadOfNavigating(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    loadNextPage();
  }

  function rememberPositionBeforeLeaving() {
    const position: SavedPosition = { lastLoadedPage, scrollY: window.scrollY };
    sessionStorage.setItem(positionKey(), JSON.stringify(position));
  }

  return (
    <div onClickCapture={rememberPositionBeforeLeaving}>
      <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-5 lg:grid-cols-4 *:reveal">
        {children}
        {loadedPages}
      </ul>
      {hasMorePages && (
        <p className="mt-6 flex flex-col items-center gap-1">
          <a
            ref={loadMoreLinkRef}
            href={pageUrls[lastLoadedPage + 1]}
            onClick={loadNextPageInsteadOfNavigating}
            className="font-semibold"
          >
            <span className="link-line">{isLoading ? "Wczytuję kolejne produkty…" : "Pokaż więcej"}</span>
          </a>
          {loadFailed && (
            <span role="alert" className="text-small">
              Nie udało się wczytać kolejnych produktów. Kliknij „Pokaż więcej”, żeby spróbować jeszcze raz.
            </span>
          )}
        </p>
      )}
    </div>
  );
}

function positionKey() {
  return `lista-produktow:${window.location.pathname}${window.location.search}`;
}

function readSavedPosition(): SavedPosition | null {
  if (typeof window === "undefined") {
    return null;
  }
  const saved = sessionStorage.getItem(positionKey());
  if (saved === null) {
    return null;
  }
  const position = savedPosition(JSON.parse(saved));
  if (position instanceof type.errors) {
    return null;
  }
  return position;
}
