"use client";

import Link from "next/link";
import {
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  startTransition,
  useEffect,
  useOptimistic,
  useState,
} from "react";
import { Button } from "@/components/button";
import { useCart } from "@/components/cart/cart-provider";
import { checkMarkClassName, Field, inputClassName, inputOnSurfaceClassName } from "@/components/field";
import { SignInForm } from "@/app/(sklep)/konto/account-view";
import { type Account, readAccount } from "@/lib/account";
import { type Cart, type CartItem, formatGrosze, type ShippingRate } from "@/lib/cart";
import { company } from "@/lib/company";
import {
  DELIVERY_COUNTRIES,
  type OrderRequest,
  PARCEL_POINT_OPERATOR_BY_SHIPPING_INSTANCE,
  type ParcelPoint,
  type PlaceOrderResult,
  POLAND,
  type PostalAddress,
  SUPPORTED_PAYMENT_METHODS,
} from "@/lib/checkout";
import { ParcelPointPicker } from "./parcel-point-picker";

const POSTCODE_PATTERN = "[0-9]{2}-[0-9]{3}";

const NO_SAVED_BUYER = {
  email: "",
  first_name: "",
  last_name: "",
  company: "",
  nip: "",
  phone: "",
  address_1: "",
  postcode: "",
  city: "",
};
type SavedBuyer = typeof NO_SAVED_BUYER;

export function CheckoutForm({ bestsellersForEmptyCart }: { bestsellersForEmptyCart: ReactNode }) {
  const { cart, isLoadingStoredCart, errorMessage } = useCart();
  const [savedAccount, setSavedAccount] = useState<Account | null>(null);
  const [isLoadingAccount, setIsLoadingAccount] = useState(true);

  useEffect(() => {
    readAccount()
      .then(setSavedAccount, (error: unknown) => console.error(error))
      .finally(() => setIsLoadingAccount(false));
  }, []);

  if (isLoadingStoredCart || isLoadingAccount) {
    return (
      <p role="status" className="mt-5">
        Wczytuję koszyk…
      </p>
    );
  }
  if (cart === null && errorMessage !== null) {
    return (
      <p role="alert" className="mt-5 font-semibold">
        {errorMessage}
      </p>
    );
  }
  if (cart === null || cart.items_count === 0) {
    return (
      <>
        <p className="mt-2 max-w-95">
          Twój koszyk jest pusty.{" "}
          <Link href="/" className="link-line font-semibold">
            Wróć do sklepu
          </Link>
          .
        </p>
        {bestsellersForEmptyCart}
      </>
    );
  }
  return (
    <>
      {savedAccount === null && <ReturningCustomerSignIn onSignedIn={setSavedAccount} />}
      <FilledCheckout key={savedAccount?.email} cart={cart} savedBuyer={savedBuyerOf(savedAccount)} />
    </>
  );
}

function ReturningCustomerSignIn({ onSignedIn }: { onSignedIn: (account: Account) => void }) {
  return (
    <details className="mt-5 bg-surface p-2">
      <summary className="cursor-pointer font-semibold">Masz konto? Zaloguj się, żeby użyć zapisanych danych</summary>
      <div className="mt-2">
        <SignInForm onSignedIn={onSignedIn} />
      </div>
    </details>
  );
}

function savedBuyerOf(account: Account | null): SavedBuyer {
  if (account === null) {
    return NO_SAVED_BUYER;
  }
  return { email: account.email, ...account.address };
}

function addressLine(buyer: SavedBuyer) {
  if (buyer.address_1 === "") {
    return "";
  }
  return `${buyer.address_1}, ${buyer.postcode} ${buyer.city}`;
}

function FilledCheckout({ cart, savedBuyer }: { cart: Cart; savedBuyer: SavedBuyer }) {
  const { isUpdating, errorMessage, submitOrder, chooseShippingCountry } = useCart();
  const [pickedPoint, setPickedPoint] = useState<{
    operator: string;
    point: ParcelPoint;
  } | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [billingAddress, setBillingAddress] = useState(() => addressLine(savedBuyer));
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [billingCountry, setBillingCountry] = useState(cart.shipping_address.country);
  const [deliveryCountry, setDeliveryCountry] = useState(POLAND);
  const [isDeliveringElsewhere, setIsDeliveringElsewhere] = useState(false);
  const searchNear = isDeliveringElsewhere ? deliveryAddress : billingAddress;

  const shippingPackage = cart.shipping_rates.at(0);
  const selectedRate = shippingPackage?.shipping_rates.find((rate) => rate.selected);
  const parcelPointOperator =
    selectedRate === undefined ? undefined : PARCEL_POINT_OPERATOR_BY_SHIPPING_INSTANCE.get(selectedRate.instance_id);
  const needsParcelPoint = parcelPointOperator !== undefined;
  const isPickedForThisOperator = pickedPoint !== null && pickedPoint.operator === parcelPointOperator;
  const parcelPoint = isPickedForThisOperator ? pickedPoint.point : null;
  const paymentMethods = SUPPORTED_PAYMENT_METHODS.filter((method) => cart.payment_methods.includes(method.id));
  const isMissingParcelPoint = needsParcelPoint && parcelPoint === null;
  const shownError = submitError ?? errorMessage;

  async function order(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isMissingParcelPoint || paymentMethod === null) {
      return;
    }
    setSubmitError(null);
    const orderRequest = orderFromForm(new FormData(event.currentTarget), isDeliveringElsewhere, paymentMethod, parcelPoint);
    let result: PlaceOrderResult;
    try {
      result = await submitOrder(orderRequest);
    } catch (error) {
      console.error(error);
      setSubmitError(
        `Nie wiemy, czy zamówienie dotarło. Sprawdź skrzynkę e-mail, zanim złożysz je ponownie, albo zadzwoń: ${company.phone}.`,
      );
      return;
    }
    if (!result.ok) {
      setSubmitError(result.message);
      return;
    }
    window.location.assign(result.redirectUrl);
  }

  function changeBillingCountry(country: string) {
    const previousCountry = billingCountry;
    setBillingCountry(country);
    if (isDeliveringElsewhere) {
      return;
    }
    chooseShippingCountry(country).then((isChosen) => {
      if (!isChosen) {
        setBillingCountry((current) => (current === country ? previousCountry : current));
      }
    });
  }

  function changeDeliveryCountry(country: string) {
    const previousCountry = deliveryCountry;
    setDeliveryCountry(country);
    chooseShippingCountry(country).then((isChosen) => {
      if (!isChosen) {
        setDeliveryCountry((current) => (current === country ? previousCountry : current));
      }
    });
  }

  function toggleDeliveringElsewhere(isDeliveringElsewhereNow: boolean) {
    setIsDeliveringElsewhere(isDeliveringElsewhereNow);
    if (isDeliveringElsewhereNow) {
      setDeliveryCountry(POLAND);
      setDeliveryAddress("");
    }
    const shippingCountry = isDeliveringElsewhereNow ? POLAND : billingCountry;
    chooseShippingCountry(shippingCountry).then((isChosen) => {
      if (!isChosen) {
        setIsDeliveringElsewhere(!isDeliveringElsewhereNow);
      }
    });
  }

  return (
    <form onSubmit={order} className="mt-5 grid items-start gap-8 lg:grid-cols-[1fr_400px]">
      <div className="grid gap-8">
        <BuyerSection
          savedBuyer={savedBuyer}
          country={billingCountry}
          onCountryChange={changeBillingCountry}
          onAddressChange={setBillingAddress}
        />
        <DeliveryAddressSection
          isDeliveringElsewhere={isDeliveringElsewhere}
          onToggle={toggleDeliveringElsewhere}
          country={deliveryCountry}
          onCountryChange={changeDeliveryCountry}
          onAddressChange={setDeliveryAddress}
        />
        <section aria-labelledby="dostawa" className="grid gap-2">
          <h2 id="dostawa" className="font-semibold">
            Dostawa
          </h2>
          {shippingPackage === undefined ? (
            <p>Podaj adres, żeby zobaczyć sposoby dostawy.</p>
          ) : (
            <ShippingOptions packageId={shippingPackage.package_id} rates={shippingPackage.shipping_rates} />
          )}
          {parcelPointOperator !== undefined && (
            <ParcelPointPicker
              key={parcelPointOperator}
              operator={parcelPointOperator}
              searchNear={searchNear}
              point={parcelPoint}
              onPick={(point) => setPickedPoint({ operator: parcelPointOperator, point })}
            />
          )}
        </section>
        <section aria-labelledby="platnosc" className="grid gap-2">
          <h2 id="platnosc" className="font-semibold">
            Płatność
          </h2>
          <ul className="grid gap-1">
            {paymentMethods.map((method) => (
              <li key={method.id}>
                <label className="flex items-start gap-1">
                  <input
                    type="radio"
                    name="payment_method"
                    value={method.id}
                    required
                    checked={paymentMethod === method.id}
                    onChange={() => setPaymentMethod(method.id)}
                    className={`mt-0.5 ${checkMarkClassName}`}
                  />
                  <span>
                    <span className="block font-semibold">{method.label}</span>
                    <span className="text-small text-mute">{method.description}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>
        <Field label="Uwagi do zamówienia (opcjonalnie)">
          <textarea name="customer_note" rows={3} className={inputClassName} />
        </Field>
      </div>
      <aside aria-labelledby="podsumowanie" className="grid gap-3 bg-surface p-3 lg:sticky lg:top-2">
        <h2 id="podsumowanie" className="font-semibold">
          Podsumowanie
        </h2>
        <OrderSummary cart={cart} />
        <CouponForm appliedCodes={cart.coupons.map((coupon) => coupon.code)} />
        <label className="flex items-start gap-1 text-small">
          <input type="checkbox" required className={`mt-0.5 ${checkMarkClassName}`} />
          <span>
            Przeczytałem i&nbsp;akceptuję{" "}
            <Link href="/regulamin/" className="link-line">
              regulamin sklepu
            </Link>
            . Dane przetwarza {company.legalName} zgodnie z&nbsp;
            <Link href="/polityka-prywatnosci/" className="link-line">
              polityką prywatności
            </Link>
            .
          </span>
        </label>
        {shownError !== null && (
          <p role="alert" className="font-semibold">
            {shownError}
          </p>
        )}
        <Button variant="accent" type="submit" disabled={isUpdating || isMissingParcelPoint}>
          {isUpdating ? "Chwileczkę…" : "Zamawiam i płacę"}
        </Button>
      </aside>
    </form>
  );
}

type BuyerSectionProps = {
  savedBuyer: SavedBuyer;
  country: string;
  onCountryChange: (country: string) => void;
  onAddressChange: (address: string) => void;
};

function BuyerSection({ savedBuyer, country, onCountryChange, onAddressChange }: BuyerSectionProps) {
  function rememberAddress(event: FormEvent<HTMLFieldSetElement>) {
    onAddressChange(searchableAddress(event.currentTarget, BILLING_FIELD_PREFIX));
  }

  return (
    <section aria-labelledby="dane" className="grid gap-2">
      <h2 id="dane" className="font-semibold">
        Dane do zamówienia i&nbsp;faktury
      </h2>
      <fieldset onChange={rememberAddress} className="grid gap-2 sm:grid-cols-2">
        <Field label="Imię">
          <input
            name="first_name"
            defaultValue={savedBuyer.first_name}
            autoComplete="given-name"
            required
            className={inputClassName}
          />
        </Field>
        <Field label="Nazwisko">
          <input
            name="last_name"
            defaultValue={savedBuyer.last_name}
            autoComplete="family-name"
            required
            className={inputClassName}
          />
        </Field>
        <Field label="E-mail">
          <input
            name="email"
            type="email"
            defaultValue={savedBuyer.email}
            autoComplete="email"
            required
            className={inputClassName}
          />
        </Field>
        <Field label="Telefon">
          <input name="phone" type="tel" defaultValue={savedBuyer.phone} autoComplete="tel" required className={inputClassName} />
        </Field>
        <Field label="Firma (opcjonalnie)">
          <input name="company" defaultValue={savedBuyer.company} autoComplete="organization" className={inputClassName} />
        </Field>
        <Field label="NIP (opcjonalnie)">
          <input name="tax_id" defaultValue={savedBuyer.nip} inputMode="numeric" className={inputClassName} />
        </Field>
        <AddressFields
          prefix={BILLING_FIELD_PREFIX}
          autoCompleteSection="billing"
          savedAddress={savedBuyer}
          country={country}
          onCountryChange={onCountryChange}
        />
      </fieldset>
    </section>
  );
}

const BILLING_FIELD_PREFIX = "";
const DELIVERY_FIELD_PREFIX = "delivery_";

function searchableAddress(fieldset: HTMLFieldSetElement, prefix: string) {
  const street = inputValue(fieldset, `${prefix}street`);
  const postcode = inputValue(fieldset, `${prefix}postcode`);
  const city = inputValue(fieldset, `${prefix}city`);
  return `${street}, ${postcode} ${city}`;
}

function inputValue(fieldset: HTMLFieldSetElement, name: string) {
  const input = fieldset.elements.namedItem(name);
  if (!(input instanceof HTMLInputElement)) {
    throw new Error(`Checkout field ${name} is missing`);
  }
  return input.value;
}

type DeliveryAddressSectionProps = {
  isDeliveringElsewhere: boolean;
  onToggle: (isDeliveringElsewhere: boolean) => void;
  country: string;
  onCountryChange: (country: string) => void;
  onAddressChange: (address: string) => void;
};

function DeliveryAddressSection({
  isDeliveringElsewhere,
  onToggle,
  country,
  onCountryChange,
  onAddressChange,
}: DeliveryAddressSectionProps) {
  return (
    <section aria-label="Adres dostawy" className="grid gap-2">
      <label className="flex items-center gap-1 font-semibold">
        <input
          type="checkbox"
          checked={isDeliveringElsewhere}
          onChange={(event) => onToggle(event.currentTarget.checked)}
          className={checkMarkClassName}
        />
        Wyślij na inny adres niż adres do faktury
      </label>
      {isDeliveringElsewhere && (
        <fieldset
          onChange={(event) => onAddressChange(searchableAddress(event.currentTarget, DELIVERY_FIELD_PREFIX))}
          className="grid gap-2 sm:grid-cols-2"
        >
          <legend className="sr-only">Adres dostawy</legend>
          <Field label="Imię">
            <input
              name={`${DELIVERY_FIELD_PREFIX}first_name`}
              autoComplete="shipping given-name"
              required
              className={inputClassName}
            />
          </Field>
          <Field label="Nazwisko">
            <input
              name={`${DELIVERY_FIELD_PREFIX}last_name`}
              autoComplete="shipping family-name"
              required
              className={inputClassName}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Firma (opcjonalnie)">
              <input name={`${DELIVERY_FIELD_PREFIX}company`} autoComplete="shipping organization" className={inputClassName} />
            </Field>
          </div>
          <AddressFields
            prefix={DELIVERY_FIELD_PREFIX}
            autoCompleteSection="shipping"
            savedAddress={null}
            country={country}
            onCountryChange={onCountryChange}
          />
        </fieldset>
      )}
    </section>
  );
}

type AddressFieldsProps = {
  prefix: string;
  autoCompleteSection: "billing" | "shipping";
  savedAddress: SavedBuyer | null;
  country: string;
  onCountryChange: (country: string) => void;
};

function AddressFields({ prefix, autoCompleteSection, savedAddress, country, onCountryChange }: AddressFieldsProps) {
  const isPolishAddress = country === POLAND;

  return (
    <>
      <div className="sm:col-span-2">
        <Field label="Kraj">
          <select
            name={`${prefix}country`}
            value={country}
            onChange={(event) => onCountryChange(event.currentTarget.value)}
            autoComplete={`${autoCompleteSection} country`}
            className={inputClassName}
          >
            {DELIVERY_COUNTRIES.map((deliveryCountry) => (
              <option key={deliveryCountry.code} value={deliveryCountry.code}>
                {deliveryCountry.name}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="Ulica i numer">
          <input
            name={`${prefix}street`}
            defaultValue={savedAddress?.address_1}
            autoComplete={`${autoCompleteSection} street-address`}
            required
            className={inputClassName}
          />
        </Field>
      </div>
      <Field label="Kod pocztowy">
        <input
          name={`${prefix}postcode`}
          defaultValue={savedAddress?.postcode}
          autoComplete={`${autoCompleteSection} postal-code`}
          required
          pattern={isPolishAddress ? POSTCODE_PATTERN : undefined}
          placeholder={isPolishAddress ? "00-000" : undefined}
          className={inputClassName}
        />
      </Field>
      <Field label="Miejscowość">
        <input
          name={`${prefix}city`}
          defaultValue={savedAddress?.city}
          autoComplete={`${autoCompleteSection} address-level2`}
          required
          className={inputClassName}
        />
      </Field>
    </>
  );
}

function ShippingOptions({ packageId, rates }: { packageId: number; rates: ShippingRate[] }) {
  const { isUpdating, chooseShippingRate } = useCart();
  const selectedRateId = rates.find((rate) => rate.selected)?.rate_id;
  const [checkedRateId, checkRateBeforeCartAnswers] = useOptimistic(selectedRateId);

  function chooseRate(rateId: string) {
    startTransition(async () => {
      checkRateBeforeCartAnswers(rateId);
      await chooseShippingRate(packageId, rateId);
    });
  }

  return (
    <ul className="grid gap-1">
      {rates.map((rate) => (
        <li key={rate.rate_id}>
          <label className="flex items-baseline gap-1">
            <input
              type="radio"
              name="shipping_rate"
              value={rate.rate_id}
              checked={rate.rate_id === checkedRateId}
              disabled={isUpdating}
              onChange={() => chooseRate(rate.rate_id)}
              className={`translate-y-0.5 ${checkMarkClassName}`}
            />
            <span className="flex-1">{rate.name}</span>
            <span className="tabular-nums">{formatGrosze(Number(rate.price))}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}

function OrderSummary({ cart }: { cart: Cart }) {
  const { totals } = cart;
  const itemsGrosze = Number(totals.total_items) + Number(totals.total_items_tax);
  const shippingGrosze = Number(totals.total_shipping) + Number(totals.total_shipping_tax);
  const discountGrosze = Number(totals.total_discount) + Number(totals.total_discount_tax);

  return (
    <>
      <ul aria-label="Zamawiane produkty" className="grid gap-1 text-small">
        {cart.items.map((item) => (
          <OrderedItem key={item.key} item={item} />
        ))}
      </ul>
      <dl className="grid grid-cols-[1fr_auto] gap-x-2 gap-y-0.5 tabular-nums">
        <dt>Produkty ({cart.items_count} szt.)</dt>
        <dd className="text-right">{formatGrosze(itemsGrosze)}</dd>
        <dt>Dostawa</dt>
        <dd className="text-right">{formatGrosze(shippingGrosze)}</dd>
        {discountGrosze > 0 && (
          <>
            <dt>Rabat</dt>
            <dd className="text-right">−{formatGrosze(discountGrosze)}</dd>
          </>
        )}
        <div className="col-span-2 mt-1 flex flex-wrap items-baseline justify-between gap-x-2">
          <dt className="font-semibold">Do zapłaty brutto</dt>
          <dd className="ml-auto text-title">{formatGrosze(Number(totals.total_price))}</dd>
        </div>
      </dl>
    </>
  );
}

function CouponForm({ appliedCodes }: { appliedCodes: string[] }) {
  const { isUpdating, addCoupon, dropCoupon } = useCart();
  const [code, setCode] = useState("");

  function applyOnEnter(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      apply();
    }
  }

  async function apply() {
    const trimmedCode = code.trim();
    if (trimmedCode === "") {
      return;
    }
    const isApplied = await addCoupon(trimmedCode);
    if (isApplied) {
      setCode("");
    }
  }

  return (
    <div className="grid gap-1">
      <label htmlFor="kod-rabatowy" className="-mb-0.5 text-small font-semibold">
        Kod rabatowy
      </label>
      <div className="flex gap-1">
        <input
          id="kod-rabatowy"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          onKeyDown={applyOnEnter}
          className={inputOnSurfaceClassName}
        />
        <Button variant="secondary" type="button" onClick={apply} disabled={isUpdating}>
          Użyj
        </Button>
      </div>
      {appliedCodes.map((appliedCode) => (
        <p key={appliedCode} className="flex justify-between text-small">
          <span className="font-semibold uppercase">{appliedCode}</span>
          <button type="button" onClick={() => dropCoupon(appliedCode)} disabled={isUpdating} className="link-line">
            Usuń
          </button>
        </p>
      ))}
    </div>
  );
}

function OrderedItem({ item }: { item: CartItem }) {
  const variantLabels: string[] = [];
  for (const attribute of item.variation) {
    variantLabels.push(`${attribute.attribute}: ${attribute.value}`);
  }
  const hasVariant = variantLabels.length > 0;

  return (
    <li className="flex justify-between gap-2">
      <span>
        <span className="font-semibold">{item.name}</span>
        {hasVariant && <span className="block text-mute">{variantLabels.join(", ")}</span>}
      </span>
      <span className="shrink-0 tabular-nums">× {item.quantity}</span>
    </li>
  );
}

function orderFromForm(
  form: FormData,
  isDeliveringElsewhere: boolean,
  paymentMethod: string,
  parcelPoint: ParcelPoint | null,
): OrderRequest {
  const text = (name: string) => String(form.get(name)).trim();
  const addressWithPrefix = (prefix: string): PostalAddress => ({
    firstName: text(`${prefix}first_name`),
    lastName: text(`${prefix}last_name`),
    company: text(`${prefix}company`),
    street: text(`${prefix}street`),
    postcode: text(`${prefix}postcode`),
    city: text(`${prefix}city`),
    country: text(`${prefix}country`),
  });
  let deliverTo: PostalAddress | null = null;
  if (isDeliveringElsewhere) {
    deliverTo = addressWithPrefix(DELIVERY_FIELD_PREFIX);
  }
  return {
    email: text("email"),
    phone: text("phone"),
    billing: addressWithPrefix(BILLING_FIELD_PREFIX),
    deliverTo,
    taxId: text("tax_id"),
    customerNote: text("customer_note"),
    paymentMethod,
    parcelPoint,
  };
}
