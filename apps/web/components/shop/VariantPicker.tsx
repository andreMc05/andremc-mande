"use client";

import { useActionState, useId, useMemo, useState } from "react";
import { addToCart, type CartActionState } from "@/app/shop/actions";
import { formatMoney } from "@/lib/shopify/format";
import type { Product, ProductVariant } from "@/lib/shopify/schemas";

type Props = {
  options: Product["options"];
  variants: ProductVariant[];
};

function findVariant(variants: ProductVariant[], selection: Record<string, string>) {
  return variants.find((v) => v.selectedOptions.every((o) => selection[o.name] === o.value));
}

export function VariantPicker({ options, variants }: Props) {
  const initial = variants.find((v) => v.availableForSale) ?? variants[0];
  const [selection, setSelection] = useState<Record<string, string>>(() =>
    Object.fromEntries((initial?.selectedOptions ?? []).map((o) => [o.name, o.value])),
  );
  const [state, formAction, pending] = useActionState<CartActionState, FormData>(addToCart, null);
  const qtyId = useId();

  const variant = useMemo(() => findVariant(variants, selection), [variants, selection]);
  const isSingleDefault = variants.length === 1 && variants[0]?.title === "Default Title";
  const available = Boolean(variant?.availableForSale);

  /** Would choosing this value (with the other current choices) give a buyable variant? */
  const valueAvailable = (name: string, value: string) =>
    Boolean(findVariant(variants, { ...selection, [name]: value })?.availableForSale);

  return (
    <div className="flex flex-col gap-6">
      {variant ? (
        <p className="m-0 flex items-baseline gap-3 font-mono text-xl">
          <span>{formatMoney(variant.price)}</span>
          {variant.compareAtPrice &&
          Number(variant.compareAtPrice.amount) > Number(variant.price.amount) ? (
            <s className="text-base text-ink-muted">
              <span className="sr-only">Was </span>
              {formatMoney(variant.compareAtPrice)}
            </s>
          ) : null}
        </p>
      ) : null}

      {!isSingleDefault
        ? options.map((option) => (
            <fieldset key={option.name} className="m-0 border-0 p-0">
              <legend className="mb-2 p-0 font-display text-sm font-semibold">
                {option.name}
                <span className="font-normal text-ink-muted">: {selection[option.name]}</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {option.optionValues.map(({ name: value }) => {
                  const id = `${qtyId}-${option.name}-${value}`.replace(/\s+/g, "-");
                  const soldOut = !valueAvailable(option.name, value);
                  return (
                    <div key={value}>
                      <input
                        type="radio"
                        id={id}
                        name={`option-${option.name}`}
                        value={value}
                        checked={selection[option.name] === value}
                        onChange={() => setSelection((s) => ({ ...s, [option.name]: value }))}
                        className="peer sr-only"
                      />
                      <label
                        htmlFor={id}
                        className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-sm border px-3 font-display text-sm font-semibold peer-checked:border-ink peer-checked:bg-ink peer-checked:text-bg-elevated peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-focus ${
                          soldOut ? "border-line text-ink-muted line-through" : "border-line hover:border-lake"
                        }`}
                      >
                        {value}
                        {soldOut ? <span className="sr-only"> (sold out)</span> : null}
                      </label>
                    </div>
                  );
                })}
              </div>
            </fieldset>
          ))
        : null}

      <form action={formAction} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="merchandiseId" value={variant?.id ?? ""} />
        <div className="flex flex-col gap-1">
          <label htmlFor={qtyId} className="font-display text-sm font-semibold">
            Quantity
          </label>
          <input
            id={qtyId}
            name="quantity"
            type="number"
            inputMode="numeric"
            min={1}
            max={20}
            defaultValue={1}
            className="min-h-11 w-20 rounded-sm border border-line bg-bg-elevated px-3 text-base"
          />
        </div>
        <button
          type="submit"
          disabled={!available || pending}
          aria-disabled={!available || pending}
          className="min-h-11 flex-1 rounded-sm border border-accent bg-accent px-6 font-display text-base font-semibold text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:border-line disabled:bg-line disabled:text-ink-muted"
        >
          {!variant ? "Unavailable" : !available ? "Sold out" : pending ? "Adding…" : "Add to cart"}
        </button>
      </form>

      <p role="status" aria-live="polite" className="m-0 min-h-6 text-sm">
        {state ? (
          <span className={state.ok ? "text-lake" : "text-accent-hover"}>{state.message}</span>
        ) : null}
      </p>
    </div>
  );
}
