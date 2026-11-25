import Link from "next/link";
import type { ReactNode } from "react";
import { CookieConsent } from "@/components/cookie-consent";
import { company } from "@/lib/company";

const beforeOrderPages = [
  { label: "Jak złożyć zamówienie", path: "/wiedza/jak-zlozyc-zamowienie/" },
  { label: "Koszt i czas dostawy", path: "/wiedza/koszt-i-czas-transportu/" },
  { label: "Rabaty na duże zamówienia", path: "/rabaty-na-duze-zamowienia/" },
  { label: "Znakowanie odzieży", path: "/znakowanie-odziezy/" },
  { label: "Tabele rozmiarów", path: "/tabele-rozmiarow/" },
];

const afterOrderPages = [
  { label: "Zwrot zamówienia", path: "/zwroty-i-wymiany/" },
  { label: "Reklamacje", path: "/reklamacje/" },
  { label: "Moje konto", path: "/konto/" },
];

const companyPages = [
  { label: "O nas", path: "/o-nas/" },
  { label: "Kontakt", path: "/kontakt/" },
  { label: "Regulamin sklepu", path: "/regulamin/" },
  { label: "Polityka prywatności", path: "/polityka-prywatnosci/" },
];

export function SiteFooter() {
  return (
    <footer className="page-width order-last mt-auto grid gap-x-3 gap-y-5 pt-16 pb-5 md:grid-cols-3 lg:grid-cols-[2fr_1fr_1fr_1fr] xl:grid-cols-4">
      <address className="not-italic md:col-span-3 lg:col-span-1">
        <p className="text-title">
          <a href={company.phoneHref} className="link-line">
            {company.phone}
          </a>
        </p>
        <p className="mt-1">{company.openingHours}</p>
        <p>
          <a href={company.emailHref} className="link-line">
            {company.email}
          </a>
        </p>
        <ul aria-label="Wertes w mediach społecznościowych" className="mt-1 flex gap-3">
          {company.socialProfiles.map((profile) => (
            <li key={profile.url}>
              <a href={profile.url} rel="noopener" className="link-line">
                {profile.name}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-small text-mute">
          {company.legalName}
          <br />
          {company.address}
          <br />
          NIP {company.taxId}
        </p>
      </address>
      <FooterLinks id="stopka-zamowienie" title="Zamówienie" pages={beforeOrderPages} />
      <FooterLinks id="stopka-po-zakupie" title="Po zakupie" pages={afterOrderPages} />
      <FooterLinks id="stopka-firma" title="Firma" pages={companyPages}>
        <li>
          <CookieConsent />
        </li>
      </FooterLinks>
    </footer>
  );
}

type FooterLinksProps = {
  id: string;
  title: string;
  pages: { label: string; path: string }[];
  children?: ReactNode;
};

function FooterLinks({ id, title, pages, children }: FooterLinksProps) {
  return (
    <nav aria-labelledby={id}>
      <h2 id={id} className="font-semibold">
        {title}
      </h2>
      <ul className="mt-1 grid justify-items-start gap-1">
        {pages.map((page) => (
          <li key={page.path}>
            <Link href={page.path} className="link-line">
              {page.label}
            </Link>
          </li>
        ))}
        {children}
      </ul>
    </nav>
  );
}
