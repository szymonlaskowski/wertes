"use client";

import { type FormEvent, type ReactNode, useRef, useState } from "react";
import { Button } from "@/components/button";
import { cartLineFromForm } from "@/lib/cart";
import { CONNECTION_ERROR } from "@/lib/connection-error";
import { type QuantityDiscountOffer, QuantityDiscountTable } from "./quantity-discount-table";
import { useCart } from "./cart-provider";

type AddToCartFormProps = {
  cartUrl: string;
  className: string;
  quantityUnit: string | null;
  submitLabel: ReactNode;
  quantityDiscounts?: QuantityDiscountOffer;
  blockedReason?: string;
  children: ReactNode;
};

export function AddToCartForm({
  cartUrl,
  className,
  quantityUnit,
  submitLabel,
  quantityDiscounts,
  blockedReason,
  children,
}: AddToCartFormProps) {
  const { addLine } = useCart();
  const [isAdding, setIsAdding] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isBlocked = blockedReason !== undefined;
  const isDisabled = isAdding || isBlocked;

  async function addWithoutLeavingThePage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const line = cartLineFromForm(new FormData(event.currentTarget));
    setIsAdding(true);
    try {
      const response = await addLine(line);
      setErrorMessage(response.ok ? null : response.message);
    } catch (error) {
      console.error(error);
      setErrorMessage(CONNECTION_ERROR);
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <form action={cartUrl} method="get" onSubmit={addWithoutLeavingThePage} className={className}>
      {children}
      {quantityDiscounts && <QuantityDiscountTable offer={quantityDiscounts} quantity={quantity} />}
      {quantityUnit === null ? (
        <>
          <input type="hidden" name="quantity" value={1} />
          <SubmitButton isAdding={isAdding} isDisabled={isDisabled} submitLabel={submitLabel} />
        </>
      ) : (
        <QuantityAndSubmit
          unit={quantityUnit}
          onQuantityChange={setQuantity}
          isAdding={isAdding}
          isDisabled={isDisabled}
          submitLabel={submitLabel}
        />
      )}
      {isBlocked && <p className="text-small font-semibold">{blockedReason}</p>}
      {errorMessage !== null && (
        <p role="alert" className="text-small font-semibold">
          {errorMessage}
        </p>
      )}
    </form>
  );
}

const stepButtonClassName =
  "flex h-6 w-5 items-center justify-center bg-surface text-body font-semibold transition-[background-color,scale] duration-(--duration-reveal) ease-(--ease-out) mouse:hover:bg-ink/10 active:scale-(--scale-press) focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ink motion-reduce:transition-none";

type QuantityAndSubmitProps = {
  unit: string;
  onQuantityChange: (quantity: number) => void;
  isAdding: boolean;
  isDisabled: boolean;
  submitLabel: ReactNode;
};

function QuantityAndSubmit({ unit, onQuantityChange, isAdding, isDisabled, submitLabel }: QuantityAndSubmitProps) {
  const quantityRef = useRef<HTMLInputElement>(null);

  function reportQuantity(quantityInput: HTMLInputElement) {
    const typedQuantity = quantityInput.valueAsNumber;
    if (Number.isInteger(typedQuantity) && typedQuantity >= 1) {
      onQuantityChange(typedQuantity);
    }
  }

  function stepQuantity(direction: "up" | "down") {
    const quantityInput = quantityRef.current;
    if (quantityInput === null) {
      return;
    }
    if (direction === "up") {
      quantityInput.stepUp();
    } else {
      quantityInput.stepDown();
    }
    reportQuantity(quantityInput);
  }

  return (
    <div data-sticky-purchase-bar className="z-10 bg-paper max-md:sticky max-md:bottom-0 max-md:-mx-2 max-md:px-2 max-md:py-1.5">
      <label htmlFor="ilosc" className="font-semibold">
        Ilość ({unit})
      </label>
      <div className="mt-1 flex gap-1 max-md:[&>button]:flex-1 max-md:[&>button]:px-1">
        <div className="flex gap-0.5">
          <button type="button" aria-label="Zmniejsz ilość" onClick={() => stepQuantity("down")} className={stepButtonClassName}>
            −
          </button>
          <input
            ref={quantityRef}
            id="ilosc"
            type="number"
            name="quantity"
            defaultValue={1}
            min={1}
            step={1}
            inputMode="numeric"
            required
            onChange={(event) => reportQuantity(event.currentTarget)}
            className="h-6 w-7 [appearance:textfield] bg-surface text-center tabular-nums focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ink [&::-webkit-inner-spin-button]:appearance-none"
          />
          <button type="button" aria-label="Zwiększ ilość" onClick={() => stepQuantity("up")} className={stepButtonClassName}>
            +
          </button>
        </div>
        <SubmitButton isAdding={isAdding} isDisabled={isDisabled} submitLabel={submitLabel} />
      </div>
    </div>
  );
}

function SubmitButton({ isAdding, isDisabled, submitLabel }: { isAdding: boolean; isDisabled: boolean; submitLabel: ReactNode }) {
  return (
    <Button variant="primary" type="submit" disabled={isDisabled}>
      {isAdding ? "Dodaję…" : submitLabel}
    </Button>
  );
}
