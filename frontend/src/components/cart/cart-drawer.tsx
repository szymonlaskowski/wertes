"use client";

import Image from "next/image";
import Link from "next/link";
import { type KeyboardEvent, type MouseEvent, useEffect, useRef } from "react";
import { Button } from "@/components/button";
import { toLocalPath } from "@/lib/catalog-paths";
import { type Cart, type CartItem, formatGrosze, priceReductionPercent } from "@/lib/cart";
import { CHECKOUT_PATH } from "@/lib/checkout";
import { priceClassName } from "@/components/price";
import { company } from "@/lib/company";
import type { ProductSummary } from "@/lib/store-api";
import { useCart } from "./cart-provider";
import { QuickAddButton } from "./quick-add-button";

const SHOWN_SUGGESTIONS = 3;

const drawerClassName =
  "m-0 ml-auto h-dvh max-h-none w-full max-w-60 bg-paper p-0 text-ink translate-x-full transition-[translate,overlay,display] transition-discrete duration-(--duration-drawer) ease-(--ease-out) open:translate-x-0 starting:open:translate-x-full backdrop:bg-ink/0 backdrop:transition-[background-color,overlay,display] backdrop:transition-discrete backdrop:duration-(--duration-drawer) open:backdrop:bg-ink/60 starting:open:backdrop:bg-ink/0 motion-reduce:transition-none motion-reduce:backdrop:transition-none";

type CartDrawerProps = { suggestions: ProductSummary[]; cartUrl: string };

export function CartDrawer({ suggestions, cartUrl }: CartDrawerProps) {
  const { cart, isOpen, closeCart } = useCart();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) {
      return;
    }
    if (isOpen && !dialog.open) {
      dialog.showModal();
    }
    if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  function closeOnBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    const clickedOutsidePanel = event.target === event.currentTarget;
    if (clickedOutsidePanel) {
      closeCart();
    }
  }

  return (
    <dialog ref={dialogRef} aria-labelledby="koszyk" onClose={closeCart} onClick={closeOnBackdropClick} className={drawerClassName}>
      <div className="flex h-full flex-col">
        <header className="flex items-baseline justify-between gap-2 px-3 pt-3 pb-2">
          <h2 id="koszyk" className="text-title">
            Koszyk
          </h2>
          <button type="button" onClick={closeCart} className="-m-2 p-2 text-small font-semibold">
            <span className="link-line">Zamknij</span>
          </button>
        </header>
        {cart !== null && cart.items.length > 0 ? (
          <FilledCart cart={cart} suggestions={suggestions} cartUrl={cartUrl} />
        ) : (
          <EmptyCart />
        )}
      </div>
    </dialog>
  );
}

function EmptyCart() {
  const { errorMessage, closeCart } = useCart();

  return (
    <div className="px-3">
      {errorMessage === null ? (
        <p>Koszyk jest pusty.</p>
      ) : (
        <p role="alert" className="font-semibold">
          {errorMessage}
        </p>
      )}
      <p className="mt-2">
        <Button variant="secondary" type="button" onClick={closeCart}>
          Wróć do zakupów
        </Button>
      </p>
    </div>
  );
}

function FilledCart({ cart, suggestions, cartUrl }: { cart: Cart } & CartDrawerProps) {
  const { errorMessage, closeCart } = useCart();
  const netGrosze = Number(cart.totals.total_items);
  const grossGrosze = netGrosze + Number(cart.totals.total_items_tax);

  return (
    <>
      <FreeShippingProgress grossGrosze={grossGrosze} />
      <div className="flex-1 overflow-y-auto px-3 py-2">
        <ul aria-label="Produkty w koszyku">
          {cart.items.map((item) => (
            <li key={item.key}>
              <CartLineItem item={item} />
            </li>
          ))}
        </ul>
        <MightBeUseful cart={cart} suggestions={suggestions} cartUrl={cartUrl} />
      </div>
      <footer className="bg-surface px-3 pt-2 pb-3">
        {errorMessage !== null && (
          <p role="alert" className="mb-2 text-small font-semibold">
            {errorMessage}
          </p>
        )}
        <dl className="flex items-baseline justify-between gap-2">
          <dt className="font-semibold">Razem</dt>
          <dd className="text-right tabular-nums">
            <span className="block text-figure">{formatGrosze(grossGrosze)} brutto</span>
            <span className="text-small text-mute">{formatGrosze(netGrosze)} netto</span>
          </dd>
        </dl>
        <Link
          href={CHECKOUT_PATH}
          onClick={closeCart}
          className="mt-2 block bg-accent px-3 py-2 text-center font-semibold transition-[background-color,color,scale] duration-(--duration-reveal) ease-(--ease-out) mouse:hover:bg-ink mouse:hover:text-paper active:scale-[0.98] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ink motion-reduce:transition-none"
        >
          Przejdź do kasy
        </Link>
        <p className="mt-1 text-center text-small text-mute">Dostawę, płatność i fakturę wybierzesz w kasie.</p>
      </footer>
    </>
  );
}

function MightBeUseful({ cart, suggestions, cartUrl }: { cart: Cart } & CartDrawerProps) {
  const shownProducts = suggestionsNotInCart(cart, suggestions);
  if (shownProducts.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="moze-ci-sie-przydac" className="mt-3 border-t-2 border-surface pt-2">
      <h3 id="moze-ci-sie-przydac" className="font-semibold">
        Może Ci się przydać
      </h3>
      <ul className="mt-1">
        {shownProducts.map((product) => (
          <SuggestionRow key={product.id} product={product} cartUrl={cartUrl} />
        ))}
      </ul>
    </section>
  );
}

function suggestionsNotInCart(cart: Cart, suggestions: ProductSummary[]) {
  const productPathsInCart = new Set<string>();
  for (const item of cart.items) {
    productPathsInCart.add(new URL(item.permalink).pathname);
  }
  const productsNotInCart: ProductSummary[] = [];
  for (const product of suggestions) {
    const isInCart = productPathsInCart.has(new URL(product.permalink).pathname);
    if (!isInCart) {
      productsNotInCart.push(product);
    }
  }
  return productsNotInCart.slice(0, SHOWN_SUGGESTIONS);
}

function SuggestionRow({ product, cartUrl }: { product: ProductSummary; cartUrl: string }) {
  const { closeCart } = useCart();
  return (
    <li className="flex flex-wrap items-center gap-2 py-1">
      <SuggestionThumbnail product={product} />
      <div className="min-w-[8rem] flex-1">
        <Link href={toLocalPath(product.permalink)} onClick={closeCart} className="line-clamp-2 text-small font-semibold">
          <span className="link-line">{product.name}</span>
        </Link>
        <div className={`text-small ${priceClassName}`} dangerouslySetInnerHTML={{ __html: product.price_html }} />
      </div>
      <SuggestionAction product={product} cartUrl={cartUrl} />
    </li>
  );
}

function SuggestionThumbnail({ product }: { product: ProductSummary }) {
  const image = product.images.at(0);
  return (
    <div className="relative size-8 shrink-0 bg-surface">
      {image && <Image src={image.src} alt="" fill sizes="64px" className="object-contain p-0.5 mix-blend-multiply" />}
    </div>
  );
}

function SuggestionAction({ product, cartUrl }: { product: ProductSummary; cartUrl: string }) {
  const { closeCart } = useCart();
  if (product.type === "simple") {
    return <QuickAddButton productId={product.id} productName={product.name} cartUrl={cartUrl} />;
  }

  return (
    <Link href={toLocalPath(product.permalink)} onClick={closeCart} className="shrink-0 text-small font-semibold">
      <span className="link-line">Wybierz wariant</span>
    </Link>
  );
}

function FreeShippingProgress({ grossGrosze }: { grossGrosze: number }) {
  const threshold = company.freeShippingFromGrossGrosze;
  const missingGrosze = threshold - grossGrosze;
  const hasFreeShipping = missingGrosze <= 0;
  const filledFraction = Math.min(grossGrosze / threshold, 1);

  return (
    <div className="px-3 pb-2">
      <p className="text-small" aria-live="polite">
        {hasFreeShipping ? (
          <b className="font-semibold">Masz darmową dostawę.</b>
        ) : (
          <>
            Do darmowej dostawy brakuje <b className="font-semibold tabular-nums">{formatGrosze(missingGrosze)}</b>
          </>
        )}
      </p>
      <div aria-hidden="true" className="mt-1 h-1 overflow-hidden bg-surface">
        <div
          className="h-full origin-left bg-accent transition-[scale] duration-(--duration-drawer) ease-(--ease-out) motion-reduce:transition-none"
          style={{ scale: `${filledFraction} 1` }}
        />
      </div>
    </div>
  );
}

function CartLineItem({ item }: { item: CartItem }) {
  const { closeCart } = useCart();
  const thumbnail = item.images.at(0);
  const lineNetGrosze = Number(item.totals.line_subtotal);
  const lineGrossGrosze = lineNetGrosze + Number(item.totals.line_subtotal_tax);
  const reductionPercent = priceReductionPercent(item);
  const variantText = item.variation.map((attribute) => `${attribute.attribute} ${attribute.value}`).join(", ");

  return (
    <article className="flex gap-2 py-1.5">
      <div className="relative size-10 shrink-0 bg-surface">
        {thumbnail && (
          <Image src={thumbnail.thumbnail} alt="" fill sizes="80px" className="object-contain p-0.5 mix-blend-multiply" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <Link href={toLocalPath(item.permalink)} onClick={closeCart} className="line-clamp-2 text-small font-semibold">
          <span className="link-line">{item.name}</span>
        </Link>
        {variantText && <p className="text-small text-mute">{variantText}</p>}
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <QuantityStepper item={item} />
          <p className="ml-auto shrink-0 text-right tabular-nums">
            <span className="block font-semibold">{formatGrosze(lineGrossGrosze)} brutto</span>
            <span className="block text-small text-mute">{formatGrosze(lineNetGrosze)} netto</span>
            {reductionPercent > 0 && <span className="block text-small">taniej o {reductionPercent}%</span>}
          </p>
        </div>
      </div>
    </article>
  );
}

function QuantityInput({ item }: { item: CartItem }) {
  const { isUpdating, changeQuantity } = useCart();

  function commitTypedQuantity(input: HTMLInputElement) {
    const typedQuantity = input.valueAsNumber;
    const isWithinLimits =
      Number.isInteger(typedQuantity) &&
      typedQuantity >= item.quantity_limits.minimum &&
      typedQuantity <= item.quantity_limits.maximum;
    if (!isWithinLimits) {
      input.value = String(item.quantity);
      return;
    }
    if (typedQuantity !== item.quantity) {
      changeQuantity(item.key, typedQuantity).then((isChanged) => {
        if (!isChanged) {
          input.value = String(item.quantity);
        }
      });
    }
  }

  function commitOnEnter(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      commitTypedQuantity(event.currentTarget);
    }
  }

  return (
    <input
      type="number"
      aria-label={`Ilość: ${item.name}`}
      defaultValue={item.quantity}
      min={item.quantity_limits.minimum}
      max={item.quantity_limits.maximum}
      step={1}
      inputMode="numeric"
      disabled={isUpdating}
      onBlur={(event) => commitTypedQuantity(event.currentTarget)}
      onKeyDown={commitOnEnter}
      className="h-4 w-6 [appearance:textfield] bg-surface text-center tabular-nums focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink disabled:text-mute [&::-webkit-inner-spin-button]:appearance-none"
    />
  );
}

const stepperButtonClassName =
  "flex size-4 items-center justify-center bg-surface font-semibold transition-[background-color,scale] duration-(--duration-reveal) ease-(--ease-out) mouse:hover:bg-ink/10 active:scale-[0.92] disabled:pointer-events-none disabled:text-mute motion-reduce:transition-none";

function QuantityStepper({ item }: { item: CartItem }) {
  const { isUpdating, changeQuantity, removeItem } = useCart();
  const canDecrease = item.quantity > item.quantity_limits.minimum;
  const canIncrease = item.quantity < item.quantity_limits.maximum;

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label={`Mniej: ${item.name}`}
        disabled={isUpdating || !canDecrease}
        onClick={() => changeQuantity(item.key, item.quantity - 1)}
        className={stepperButtonClassName}
      >
        −
      </button>
      <QuantityInput key={item.quantity} item={item} />
      <button
        type="button"
        aria-label={`Więcej: ${item.name}`}
        disabled={isUpdating || !canIncrease}
        onClick={() => changeQuantity(item.key, item.quantity + 1)}
        className={stepperButtonClassName}
      >
        +
      </button>
      <button
        type="button"
        disabled={isUpdating}
        onClick={() => removeItem(item.key)}
        className="ml-1 text-small text-mute disabled:pointer-events-none"
      >
        <span className="link-line">Usuń</span>
        <span className="sr-only">: {item.name}</span>
      </button>
    </div>
  );
}
