import { LIVE_SHOP_URL } from "./articles";

const LOCAL_SITE_URL = "http://localhost:3000";

const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const siteUrl = productionHost === undefined ? LOCAL_SITE_URL : `https://${productionHost}`;

export const isLiveShop = siteUrl === LIVE_SHOP_URL;
