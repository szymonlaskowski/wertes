import type { NextConfig } from "next";
import { ACCOUNT_PROXY_PATH } from "./src/lib/account";
import { CART_PROXY_PATH } from "./src/lib/cart";
import { CHECKOUT_PROXY_PATH } from "./src/lib/checkout";
import { CONTACT_FORM_ID, CONTACT_FORM_PROXY_PATH } from "./src/lib/contact-form";

const wordpressUrl = process.env.WP_URL;
if (!wordpressUrl) {
  throw new Error("WP_URL is missing, copy .env.example to .env");
}

const nextConfig: NextConfig = {
  devIndicators: false,
  trailingSlash: true,
  images: {
    remotePatterns: [new URL(`${wordpressUrl}/wp-content/uploads/**`)],
  },
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      { source: "/wp-content/uploads/:path*", destination: `${wordpressUrl}/wp-content/uploads/:path*` },
      { source: `${CART_PROXY_PATH}/:path*`, destination: `${wordpressUrl}/wp-json/wc/store/v1/cart/:path*` },
      { source: `${CHECKOUT_PROXY_PATH}/`, destination: `${wordpressUrl}/wp-json/wc/store/v1/checkout` },
      { source: `${ACCOUNT_PROXY_PATH}/:path*`, destination: `${wordpressUrl}/wp-json/wertes/v1/konto/:path*` },
      {
        source: CONTACT_FORM_PROXY_PATH,
        destination: `${wordpressUrl}/wp-json/contact-form-7/v1/contact-forms/${CONTACT_FORM_ID}/feedback`,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
