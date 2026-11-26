import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductGrid, ProductGridSkeleton } from "@/components/shop/ProductGrid";
import { ShopNav, ShopNavSkeleton } from "@/components/shop/ShopNav";
import { searchProducts } from "@/lib/shopify/catalog";

export const metadata: Metadata = {
  title: "Search the shop",
  robots: { index: false, follow: true },
};

type Props = PageProps<"/shop/search">;

async function Results({ searchParams }: Pick<Props, "searchParams">) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim().slice(0, 100) ?? "";
  const products = q ? await searchProducts(q) : [];

  return (
    <>
      <header className="max-w-2xl py-16 md:py-20">
        <p className="m-0 font-mono text-xs font-medium uppercase tracking-[0.14em] text-lake">Search</p>
        <h1 className="mt-3 mb-0 text-balance text-4xl md:text-5xl">
          {q ? <>Results for “{q}”</> : "Search the shop"}
        </h1>
      </header>
      <div className="flex flex-col gap-10">
        <Suspense fallback={<ShopNavSkeleton />}>
          <ShopNav query={q} />
        </Suspense>
        <p role="status" className="m-0 text-ink-muted">
          {q ? `${products.length} ${products.length === 1 ? "product" : "products"} found.` : "Type a search above."}
        </p>
        {products.length ? <ProductGrid products={products} label="Search results" /> : null}
      </div>
    </>
  );
}

export default function SearchPage({ searchParams }: Props) {
  return (
    <div className="page-shell pb-20">
      <Suspense fallback={<div className="py-16"><ProductGridSkeleton count={3} /></div>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
