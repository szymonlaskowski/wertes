import { OWN_BRAND_SLUG } from "@/lib/catalog";
import { listBestsellersInStock, listCategories, wordpressUrl } from "@/lib/store-api";
import { CartDrawer } from "./cart-drawer";

const SUGGESTION_CANDIDATES = 8;

export async function CartDrawerWithSuggestions() {
  const cartUrl = wordpressUrl("/koszyk/");
  const categories = await listCategories();
  const ownBrand = categories.find((category) => category.slug === OWN_BRAND_SLUG);
  if (ownBrand === undefined) {
    return <CartDrawer suggestions={[]} cartUrl={cartUrl} />;
  }
  const suggestions = await listBestsellersInStock(ownBrand.id, SUGGESTION_CANDIDATES);
  return <CartDrawer suggestions={suggestions} cartUrl={cartUrl} />;
}
