import { AddToCartForm } from "@/components/cart/add-to-cart-form";
import type { QuantityDiscountOffer } from "@/components/cart/quantity-discount-table";
import type { SaleUnit } from "@/lib/sale-unit";

type PurchaseFormProps = { productId: number; cartUrl: string; unit: SaleUnit; quantityDiscounts: QuantityDiscountOffer };

export function PurchaseForm({ productId, cartUrl, unit, quantityDiscounts }: PurchaseFormProps) {
  return (
    <AddToCartForm
      cartUrl={cartUrl}
      className="flex flex-col gap-3"
      quantityUnit={unit.countOf}
      submitLabel="Dodaj do koszyka"
      quantityDiscounts={quantityDiscounts}
    >
      <input type="hidden" name="add-to-cart" value={productId} />
    </AddToCartForm>
  );
}
