import { findBySlug, OWN_BRAND_SLUG } from "@/lib/catalog";
import { listBestsellersInStock, listCategories, wordpressUrl } from "@/lib/store-api";
import { CartDrawer } from "./cart-drawer";

const SUGGESTION_CANDIDATES = 8;

export async function CartDrawerWithSuggestions() {
  const ownBrand = findBySlug(await listCategories(), OWN_BRAND_SLUG);
  const suggestions = await listBestsellersInStock(ownBrand.id, SUGGESTION_CANDIDATES);
  return <CartDrawer suggestions={suggestions} cartUrl={wordpressUrl("/koszyk/")} />;
}
