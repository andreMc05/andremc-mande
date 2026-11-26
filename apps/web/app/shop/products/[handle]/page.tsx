import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductGrid } from "@/components/shop/ProductGrid";
import { VariantPicker } from "@/components/shop/VariantPicker";
import { getProduct, getRecommendations } from "@/lib/shopify/catalog";
import { paragraphs } from "@/lib/shopify/format";
import type { Product } from "@/lib/shopify/schemas";
import { siteConfig } from "@/lib/site";

type Props = PageProps<"/shop/products/[handle]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  const product = await getProduct(handle);
  if (!product) return {};
  const description = product.seo.description ?? product.description.slice(0, 160);
  return {
    title: product.seo.title ?? product.title,
    description,
    alternates: { canonical: `/shop/products/${product.handle}` },
    openGraph: {
      title: product.title,
      description,
      images: product.featuredImage
        ? [{ url: product.featuredImage.url, alt: product.featuredImage.altText ?? product.title }]
        : undefined,
    },
  };
}

/** schema.org Product data. Serialized with < escaped so it can't close the script tag. */
function ProductJsonLd({ product }: { product: Product }) {
  const url = `${siteConfig.url}/shop/products/${product.handle}`;
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    image: product.images.nodes.map((i) => i.url),
    brand: { "@type": "Brand", name: siteConfig.brand },
    url,
    offers: product.variants.nodes.map((v) => ({
      "@type": "Offer",
      sku: v.id.split("/").pop(),
      name: v.title,
      price: v.price.amount,
      priceCurrency: v.price.currencyCode,
      availability: v.availableForSale ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url,
    })),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

async function Recommendations({ productId }: { productId: string }) {
  const items = await getRecommendations(productId);
  if (!items.length) return null;
  return (
    <section aria-labelledby="pairs-well" className="mt-20">
      <h2 id="pairs-well" className="mt-0 mb-6 text-2xl">
        Pairs well with
      </h2>
      <ProductGrid products={items} label="Recommended products" />
    </section>
  );
}

async function ProductContent({ params }: Pick<Props, "params">) {
  const { handle } = await params;
  const product = await getProduct(handle);
  if (!product) notFound();

  const [main, ...rest] = product.images.nodes.length
    ? product.images.nodes
    : product.featuredImage
      ? [product.featuredImage]
      : [];

  return (
    <article>
      <ProductJsonLd product={product} />
      <nav aria-label="Breadcrumb" className="py-6 font-display text-sm">
        <ol className="m-0 flex list-none gap-2 p-0 text-ink-muted">
          <li>
            <Link href="/shop" className="no-underline hover:text-lake">
              Shop
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">
            {product.title}
          </li>
        </ol>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16">
        <div className="flex flex-col gap-4">
          {main ? (
            <div className="relative aspect-square overflow-hidden rounded-sm border border-line bg-bg-elevated">
              <Image
                src={main.url}
                alt={main.altText ?? product.title}
                fill
                preload
                sizes="(min-width: 1024px) 38rem, 92vw"
                className="object-cover"
              />
            </div>
          ) : null}
          {rest.length ? (
            <ul aria-label="More photos" className="m-0 grid list-none grid-cols-3 gap-4 p-0">
              {rest.map((img) => (
                <li key={img.url} className="relative aspect-square overflow-hidden rounded-sm border border-line">
                  <Image src={img.url} alt={img.altText ?? ""} fill sizes="12rem" className="object-cover" />
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="flex flex-col gap-6">
          <header>
            {product.productType ? (
              <p className="m-0 font-mono text-xs font-medium uppercase tracking-[0.14em] text-lake">
                {product.productType}
              </p>
            ) : null}
            <h1 className="mt-3 mb-0 text-balance text-4xl">{product.title}</h1>
          </header>

          <VariantPicker options={product.options} variants={product.variants.nodes} />

          <div className="border-t border-line pt-6">
            <h2 className="mt-0 mb-3 text-lg">Details</h2>
            {paragraphs(product.description).map((p, i) => (
              <p key={i} className="mt-0 mb-3 text-ink-muted">
                {p}
              </p>
            ))}
            <p className="mt-4 mb-0 text-sm text-ink-muted">
              Printed to order. Most orders ship in 2–7 business days.{" "}
              <Link href="/shop/policies/shipping-policy" className="text-lake">
                Shipping
              </Link>{" "}
              ·{" "}
              <Link href="/shop/policies/refund-policy" className="text-lake">
                Returns
              </Link>
            </p>
          </div>
        </div>
      </div>

      <Suspense fallback={null}>
        <Recommendations productId={product.id} />
      </Suspense>
    </article>
  );
}

export default function ProductPage({ params }: Props) {
  return (
    <div className="page-shell pb-20">
      <Suspense
        fallback={
          <div aria-hidden="true" className="grid gap-10 py-16 lg:grid-cols-2">
            <div className="aspect-square animate-pulse rounded-sm bg-line/60 motion-reduce:animate-none" />
            <div className="h-64 rounded-sm bg-line/40" />
          </div>
        }
      >
        <ProductContent params={params} />
      </Suspense>
    </div>
  );
}
