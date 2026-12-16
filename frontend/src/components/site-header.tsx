import Image from "next/image";
import Link from "next/link";
import { DepartmentNav } from "@/components/department-nav";
import { CartButton } from "@/components/cart/cart-button";
import { ChatButton } from "@/components/help-widget";
import { AccountIcon } from "@/components/icons";
import { SearchBox } from "@/components/search-box";
import { listSuggestibleCategories } from "@/lib/catalog";
import { company } from "@/lib/company";
import { listCategories } from "@/lib/store-api";

export async function SiteHeader() {
  const suggestibleCategories = listSuggestibleCategories(await listCategories());

  return (
    <header className="relative border-b-2 border-surface">
      <TopBar />
      <div className="page-width flex flex-wrap items-end gap-x-3 gap-y-2 py-2 md:gap-x-5">
        <Link href="/" className="pb-1">
          <Image src="/wertes-logo.svg" alt="wertes, strona główna" width={152} height={30} priority />
        </Link>
        <SearchBox categories={suggestibleCategories} />
        <div className="ml-auto flex items-center gap-3 pb-1.5 font-semibold md:ml-0">
          <Link href="/konto/" prefetch={false} className={iconLinkClassName}>
            <AccountIcon />
            <span className="link-line max-lg:sr-only">Konto</span>
          </Link>
          <CartButton className={iconLinkClassName} />
        </div>
      </div>
      <div className="mx-auto max-w-180">
        <DepartmentNav />
      </div>
    </header>
  );
}

function TopBar() {
  return (
    <div className="bg-ink text-small text-paper">
      <div className="page-width flex flex-wrap items-center gap-x-4 py-1">
        <b className="font-semibold max-sm:hidden">Sklep i&nbsp;hurtownia BHP</b>
        <span>Darmowa dostawa od&nbsp;{company.freeShippingFrom}</span>
        <span className="max-md:hidden">Faktura VAT do&nbsp;każdego zamówienia</span>
        <ChatButton className="-my-1 ml-auto cursor-pointer py-1 font-semibold focus-visible:outline-2 focus-visible:outline-accent" />
        <a
          href={company.emailHref}
          className="-my-1 py-1 font-semibold focus-visible:outline-2 focus-visible:outline-accent"
        >
          <span className="link-line">{company.email}</span>
        </a>
        <a
          href={company.phoneHref}
          className="-my-1 py-1 font-semibold text-accent focus-visible:outline-2 focus-visible:outline-accent"
        >
          <span className="link-line">{company.phone}</span>
        </a>
      </div>
    </div>
  );
}

const iconLinkClassName = "group flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-ink";
