const FREE_SHIPPING_FROM_ZLOTY = 500;

export const company = {
  name: "Wertes",
  legalName: "Wertes Jarosław Kowalczyk",
  address: "Wiązowa 12, 87-800 Włocławek",
  taxId: "8351124370",
  phone: "780 531 108",
  phoneHref: "tel:+48780531108",
  email: "biuro@wertes.pl",
  emailHref: "mailto:biuro@wertes.pl",
  openingHours: "Poniedziałek – piątek, 8:00 – 16:00",
  socialProfiles: [
    { name: "Facebook", url: "https://www.facebook.com/sklepwertes" },
    { name: "Instagram", url: "https://www.instagram.com/wertes.pl" },
  ],
  freeShippingFrom: `${FREE_SHIPPING_FROM_ZLOTY} zł`,
  freeShippingFromGrossGrosze: FREE_SHIPPING_FROM_ZLOTY * 100,
  bulkDiscounts: [
    { from: "1500 zł", percent: "4%", code: "DUZ4ZAM" },
    { from: "8000 zł", percent: "7%", code: "DUZ7ZAM" },
  ],
};
