import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductGrid, ProductGridSkeleton } from "@/components/shop/ProductGrid";
import { ShopNav, ShopNavSkeleton } from "@/components/shop/ShopNav";
import { ShopUnavailable } from "@/components/shop/ShopUnavailable";
import { getCollection } from "@/lib/shopify/catalog";

type Props = PageProps<"/shop/collections/[handle]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  const collection = await getCollection(handle);
  if (!collection) return {};
  return {
    title: collection.seo.title ?? collection.title,
    description: collection.seo.description ?? collection.description,
    alternates: { canonical: `/shop/collections/${collection.handle}` },
  };
}

// Params are awaited inside <Suspense> so unknown collections still get an
// instant App Shell and are cached after their first visit (ISR with Cache Components).
async function CollectionContent({ params }: Pick<Props, "params">) {
  const { handle } = await params;
  const collection = await getCollection(handle);
  if (!collection) notFound();

  return (
    <>
      <header className="max-w-2xl py-16 md:py-20">
        <p className="m-0 font-mono text-xs font-medium uppercase tracking-[0.14em] text-lake">Collection</p>
        <h1 className="mt-3 mb-0 text-balance text-4xl md:text-5xl">{collection.title}</h1>
        {collection.description ? (
          <p className="mt-4 mb-0 text-lg text-ink-muted">{collection.description}</p>
        ) : null}
      </header>
      <div className="flex flex-col gap-10">
        <Suspense fallback={<ShopNavSkeleton />}>
          <ShopNav current={collection.handle} />
        </Suspense>
        {collection.products.nodes.length ? (
          <ProductGrid products={collection.products.nodes} label={`${collection.title} products`} />
        ) : (
          <ShopUnavailable reason="empty" />
        )}
      </div>
    </>
  );
}

export default function CollectionPage({ params }: Props) {
  return (
    <div className="page-shell pb-20">
      <Suspense
        fallback={
          <div className="py-16 md:py-20">
            <ProductGridSkeleton />
          </div>
        }
      >
        <CollectionContent params={params} />
      </Suspense>
    </div>
  );
}
