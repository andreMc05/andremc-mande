import Image from "next/image";
import Link from "next/link";
import { formatPriceRange } from "@/lib/shopify/format";
import type { ProductCard as ProductCardData } from "@/lib/shopify/schemas";

export function ProductCard({ product }: { product: ProductCardData }) {
  const { minVariantPrice, maxVariantPrice } = product.priceRange;
  return (
    <li className="group">
      <Link
        href={`/shop/products/${product.handle}`}
        className="block rounded-sm no-underline"
      >
        <div className="relative aspect-square overflow-hidden rounded-sm border border-line bg-bg-elevated">
          {product.featuredImage ? (
            <Image
              src={product.featuredImage.url}
              alt={product.featuredImage.altText ?? product.title}
              fill
              sizes="(min-width: 1024px) 22rem, (min-width: 640px) 45vw, 90vw"
              className="object-cover transition-transform duration-[var(--duration)] ease-[var(--ease-out)] group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />
          ) : null}
          {!product.availableForSale ? (
            <span className="absolute left-3 top-3 rounded-sm bg-ink px-2 py-1 font-mono text-xs text-bg-elevated">
              Sold out
            </span>
          ) : null}
        </div>
        <h3 className="mt-3 mb-0 text-base text-ink group-hover:text-lake">{product.title}</h3>
        <p className="m-0 mt-1 font-mono text-sm text-ink-muted">
          {formatPriceRange(minVariantPrice, maxVariantPrice)}
        </p>
      </Link>
    </li>
  );
}

export function ProductGrid({
  products,
  label,
}: {
  products: ProductCardData[];
  label: string;
}) {
  return (
    <ul
      aria-label={label}
      className="m-0 grid list-none grid-cols-1 gap-x-6 gap-y-10 p-0 sm:grid-cols-2 lg:grid-cols-3"
    >
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </ul>
  );
}

export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <ul
      aria-hidden="true"
      className="m-0 grid list-none grid-cols-1 gap-x-6 gap-y-10 p-0 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: count }, (_, i) => (
        <li key={i}>
          <div className="aspect-square animate-pulse rounded-sm bg-line/60 motion-reduce:animate-none" />
          <div className="mt-3 h-4 w-2/3 rounded-sm bg-line/60" />
          <div className="mt-2 h-3 w-1/4 rounded-sm bg-line/60" />
        </li>
      ))}
    </ul>
  );
}
