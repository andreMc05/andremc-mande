import type { Metadata } from "next";
import { Suspense } from "react";
import { PageIntro } from "@/components/PageIntro";
import { ProductGrid, ProductGridSkeleton } from "@/components/shop/ProductGrid";
import { ShopNav, ShopNavSkeleton } from "@/components/shop/ShopNav";
import { ShopUnavailable } from "@/components/shop/ShopUnavailable";
import { getProducts } from "@/lib/shopify/catalog";
import { isShopifyConfigured } from "@/lib/shopify/config";

export const metadata: Metadata = {
  title: "Shop",
  description: "Non-music merch from andremcmade, printed to order and shipped from the US.",
  alternates: { canonical: "/shop" },
};

async function AllProducts() {
  const products = await getProducts(48);
  if (products.length === 0) return <ShopUnavailable reason="empty" />;
  return <ProductGrid products={products} label="All products" />;
}

export default function ShopPage() {
  const open = isShopifyConfigured();
  return (
    <div className="page-shell pb-20">
      <PageIntro
        eyebrow="Merch"
        title="Shop"
        description="Non-music merch, printed to order and shipped from the US. Music and music merch live on the separate music site."
      />
      {open ? (
        <div className="flex flex-col gap-10">
          <Suspense fallback={<ShopNavSkeleton />}>
            <ShopNav current="all" />
          </Suspense>
          <Suspense fallback={<ProductGridSkeleton />}>
            <AllProducts />
          </Suspense>
        </div>
      ) : (
        <ShopUnavailable />
      )}
    </div>
  );
}
