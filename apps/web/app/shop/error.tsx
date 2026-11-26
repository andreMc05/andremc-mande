"use client";

import Link from "next/link";

export default function ShopError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="page-shell py-20">
      <section role="alert" className="max-w-xl rounded-sm border border-line bg-bg-elevated p-6">
        <h1 className="m-0 text-2xl">The shop is having trouble</h1>
        <p className="mt-3 mb-0 text-ink-muted">
          We couldn&apos;t load products right now. Your cart is safe; please try again in a moment.
        </p>
        <div className="mt-5 flex gap-4">
          <button
            type="button"
            onClick={reset}
            className="min-h-11 rounded-sm border border-ink bg-ink px-4 font-display text-sm font-semibold text-bg-elevated"
          >
            Try again
          </button>
          <Link href="/" className="inline-flex min-h-11 items-center font-display text-sm font-semibold text-lake">
            Back home
          </Link>
        </div>
      </section>
    </div>
  );
}
