import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { PageTitle } from "@/components/page-title";
import { ShelfTile } from "@/components/shelf-tile";
import { articlePath, findArticleBySlug } from "@/lib/articles";
import { wordpressUrl } from "@/lib/store-api";
import { bindSingleLetterWords } from "@/lib/typography";
import {
  chapterList,
  claimFormUrl,
  cleanPageHtml,
  CONTENT_PAGE_SLUGS,
  findContentPage,
  logoFormats,
  SIZE_TABLES,
} from "@/lib/wordpress-pages";
import { ChapterList } from "./chapter-list";
import { ComplaintStart, ReturnStart } from "./claim-start";
import { DiscountSteps } from "./discount-steps";
import { LogoFormats } from "./logo-formats";

export function generateStaticParams() {
  return CONTENT_PAGE_SLUGS.map((slug) => ({ strona: slug }));
}

export async function generateMetadata(props: PageProps<"/[strona]">): Promise<Metadata> {
  const { strona } = await props.params;
  const page = await loadPage(strona);
  return { title: page.title.rendered };
}

export default async function ContentPage(props: PageProps<"/[strona]">) {
  const { strona } = await props.params;
  const page = await loadPage(strona);
  const contentHtml = cleanPageHtml(page.content.rendered, wordpressUrl(""), page.title.rendered);
  const isSizeTable = SIZE_TABLES.some((table) => table.slug === strona);
  const aside = asideFor(strona, contentHtml);

  return (
    <main className="page-width pt-3 pb-10">
      {isSizeTable && (
        <nav aria-label="Ścieżka" className="mb-2 text-small text-mute">
          <Link href="/tabele-rozmiarow/">
            <span className="link-line">Tabele rozmiarów</span>
          </Link>
        </nav>
      )}
      <div className="max-w-[20ch] text-title">
        <PageTitle>{bindSingleLetterWords(page.title.rendered)}</PageTitle>
      </div>
      {isSizeTable && <SizeTableSwitch currentSlug={strona} />}
      <div className={aside === null ? "mt-5" : "mt-5 grid items-start gap-x-8 gap-y-5 lg:grid-cols-2"}>
        {aside !== null && <aside className="lg:sticky lg:top-3 lg:col-start-2 lg:row-start-1">{aside}</aside>}
        <div
          className={isSizeTable ? "article-body max-w-none" : "article-body min-w-0"}
          dangerouslySetInnerHTML={{ __html: contentHtml }}
        />
      </div>
    </main>
  );
}

function asideFor(slug: string, contentHtml: string) {
  if (slug === "rabaty-na-duze-zamowienia") {
    return <DiscountSteps />;
  }
  if (slug === "znakowanie-odziezy") {
    return <LogoFormats formats={logoFormats(contentHtml)} />;
  }
  if (slug === "regulamin" || slug === "polityka-prywatnosci") {
    return <ChapterList chapters={chapterList(contentHtml)} />;
  }
  const formUrl = claimFormUrl(contentHtml);
  if (slug === "zwroty-i-wymiany" && formUrl !== null) {
    return <ReturnStart formUrl={formUrl} />;
  }
  if (slug === "reklamacje" && formUrl !== null) {
    return <ComplaintStart formUrl={formUrl} />;
  }
  return null;
}

function SizeTableSwitch({ currentSlug }: { currentSlug: string }) {
  return (
    <nav aria-label="Tabele rozmiarów" className="mt-4">
      <ul className="grid grid-cols-3 gap-1 lg:max-w-[68ch]">
        {SIZE_TABLES.map((table) => (
          <li key={table.slug}>
            <ShelfTile
              href={`/${table.slug}/`}
              name={table.brand}
              detail={table.covers}
              isCurrent={table.slug === currentSlug}
            />
          </li>
        ))}
      </ul>
    </nav>
  );
}

async function loadPage(slug: string) {
  const isShopPage = CONTENT_PAGE_SLUGS.includes(slug);
  if (!isShopPage) {
    await redirectOldArticleAddress(slug);
    notFound();
  }
  const page = await findContentPage(slug);
  if (!page) {
    notFound();
  }
  return page;
}

const WORDPRESS_SLUG = /^[\p{L}\p{N}_%-]+$/u;

async function redirectOldArticleAddress(slug: string) {
  const couldBeArticle = WORDPRESS_SLUG.test(slug);
  if (!couldBeArticle) {
    return;
  }
  const article = await findArticleBySlug(slug);
  if (article) {
    permanentRedirect(articlePath(article));
  }
}
