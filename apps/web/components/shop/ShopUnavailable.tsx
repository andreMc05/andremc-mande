import Link from "next/link";

/** Shown when Shopify env vars aren't set (local dev, preview) or nothing is published yet. */
export function ShopUnavailable({ reason = "closed" }: { reason?: "closed" | "empty" }) {
  return (
    <section className="max-w-xl rounded-sm border border-line bg-bg-elevated p-6">
      <h2 className="m-0 text-2xl">
        {reason === "closed" ? "The shop opens soon" : "New merch is on the way"}
      </h2>
      <p className="mt-3 mb-0 text-ink-muted">
        {reason === "closed"
          ? "Non-music merch made to order. Music and music merch live on the separate music site."
          : "Nothing is listed right now. Check back shortly."}
      </p>
      <p className="mt-4 mb-0">
        <Link href="/contact" className="font-display text-sm font-semibold text-lake">
          Get in touch
        </Link>
      </p>
    </section>
  );
}
