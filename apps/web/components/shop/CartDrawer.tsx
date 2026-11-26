"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { updateCartLine, type CartActionState } from "@/app/shop/actions";
import { formatMoney } from "@/lib/shopify/format";
import type { Cart, CartLine } from "@/lib/shopify/schemas";

type Props = {
  cart: Cart | null;
  /** Pre-validated checkout URL (null hides the button). */
  checkoutUrl: string | null;
};

/**
 * Cart in a native <dialog>: showModal() gives focus containment, Esc to close
 * and returns focus to the opener, with no focus-trap library.
 */
export function CartDrawer({ cart, checkoutUrl }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const count = cart?.totalQuantity ?? 0;
  const lines = cart?.lines.nodes ?? [];

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-line bg-bg-elevated px-3 font-display text-sm font-semibold hover:border-lake"
        aria-haspopup="dialog"
        aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
      >
        Cart
        <span className="rounded-sm bg-ink px-1.5 font-mono text-xs text-bg-elevated" aria-hidden="true">
          {count}
        </span>
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="cart-title"
        onClick={(e) => {
          if (e.target === dialogRef.current) dialogRef.current.close();
        }}
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-md border-0 border-l border-line bg-bg-elevated p-0 text-ink backdrop:bg-ink/40"
      >
        <div className="flex h-full flex-col">
          <header className="flex items-center justify-between border-b border-line px-6 py-4">
            <h2 id="cart-title" className="m-0 text-xl">
              Your cart
            </h2>
            <form method="dialog">
              <button
                type="submit"
                className="min-h-11 rounded-sm border border-line px-3 font-display text-sm font-semibold hover:border-lake"
              >
                Close<span className="sr-only"> cart</span>
              </button>
            </form>
          </header>

          {lines.length === 0 ? (
            <div className="flex-1 px-6 py-8">
              <p className="m-0 text-ink-muted">Your cart is empty.</p>
              <p className="mt-4 mb-0">
                <Link href="/shop" className="font-display text-sm font-semibold text-lake" onClick={() => dialogRef.current?.close()}>
                  Browse the shop
                </Link>
              </p>
            </div>
          ) : (
            <ul aria-label="Cart items" className="m-0 flex-1 list-none overflow-y-auto px-6 py-2">
              {lines.map((line) => (
                <CartLineRow key={line.id} line={line} onNavigate={() => dialogRef.current?.close()} />
              ))}
            </ul>
          )}

          {cart && lines.length > 0 ? (
            <footer className="border-t border-line px-6 py-5">
              <p className="m-0 flex justify-between font-display font-semibold">
                <span>Subtotal</span>
                <span className="font-mono">{formatMoney(cart.cost.subtotalAmount)}</span>
              </p>
              <p className="mt-1 mb-4 text-sm text-ink-muted">Shipping and tax are calculated at checkout.</p>
              {checkoutUrl ? (
                <a
                  href={checkoutUrl}
                  className="flex min-h-12 items-center justify-center rounded-sm bg-accent px-6 font-display font-semibold text-white no-underline hover:bg-accent-hover"
                >
                  Check out
                </a>
              ) : (
                <p className="m-0 text-sm text-accent-hover">Checkout is temporarily unavailable.</p>
              )}
            </footer>
          ) : null}
        </div>
      </dialog>
    </>
  );
}

function CartLineRow({ line, onNavigate }: { line: CartLine; onNavigate: () => void }) {
  const [state, formAction, pending] = useActionState<CartActionState, FormData>(updateCartLine, null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const image = line.merchandise.image ?? line.merchandise.product.featuredImage;
  const options = line.merchandise.selectedOptions
    .filter((o) => o.value !== "Default Title")
    .map((o) => o.value)
    .join(" / ");

  useEffect(() => {
    if (state && !state.ok) statusRef.current?.focus();
  }, [state]);

  return (
    <li className="flex gap-4 border-b border-line py-4 last:border-b-0">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-sm border border-line">
        {image ? (
          <Image src={image.url} alt="" fill sizes="80px" className="object-cover" />
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Link
          href={`/shop/products/${line.merchandise.product.handle}`}
          onClick={onNavigate}
          className="font-display text-sm font-semibold no-underline hover:text-lake"
        >
          {line.merchandise.product.title}
        </Link>
        {options ? <p className="m-0 text-sm text-ink-muted">{options}</p> : null}
        <div className="mt-1 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1" role="group" aria-label={`Quantity for ${line.merchandise.product.title}`}>
            <QtyButton action={formAction} lineId={line.id} quantity={line.quantity - 1} pending={pending} label={line.quantity === 1 ? "Remove" : "Decrease quantity"}>
              −
            </QtyButton>
            <span className="min-w-8 text-center font-mono text-sm" aria-live="polite">
              {line.quantity}
            </span>
            <QtyButton action={formAction} lineId={line.id} quantity={line.quantity + 1} pending={pending} label="Increase quantity" disabled={line.quantity >= 20}>
              +
            </QtyButton>
          </div>
          <span className="font-mono text-sm">{formatMoney(line.cost.totalAmount)}</span>
        </div>
        <form action={formAction}>
          <input type="hidden" name="lineId" value={line.id} />
          <input type="hidden" name="quantity" value="0" />
          <button type="submit" disabled={pending} className="mt-1 min-h-11 p-0 text-left font-display text-xs font-semibold text-ink-muted underline hover:text-accent-hover">
            Remove<span className="sr-only"> {line.merchandise.product.title}</span>
          </button>
        </form>
        {state && !state.ok ? (
          <p ref={statusRef} tabIndex={-1} role="alert" className="m-0 text-sm text-accent-hover">
            {state.message}
          </p>
        ) : null}
      </div>
    </li>
  );
}

function QtyButton({
  action,
  lineId,
  quantity,
  pending,
  label,
  disabled,
  children,
}: {
  action: (formData: FormData) => void;
  lineId: string;
  quantity: number;
  pending: boolean;
  label: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="lineId" value={lineId} />
      <input type="hidden" name="quantity" value={quantity} />
      <button
        type="submit"
        disabled={pending || disabled}
        aria-label={label}
        className="inline-flex size-11 items-center justify-center rounded-sm border border-line font-mono hover:border-lake disabled:opacity-50"
      >
        {children}
      </button>
    </form>
  );
}
