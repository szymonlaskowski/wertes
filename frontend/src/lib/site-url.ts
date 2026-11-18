export const LIVE_SHOP_URL = "https://wertes.pl";

const LOCAL_SITE_URL = "http://localhost:3000";

const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const siteUrl = productionHost === undefined ? LOCAL_SITE_URL : `https://${productionHost}`;

export const isLiveShop = siteUrl === LIVE_SHOP_URL;

export const shopOpenGraph = { siteName: "Wertes", locale: "pl_PL", type: "website" } as const;
