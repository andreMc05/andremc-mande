import { unstable_rethrow } from "next/navigation";
import { getCart } from "@/lib/shopify/cart";
import { isShopifyConfigured, safeCheckoutUrl } from "@/lib/shopify/config";
import { CartDrawer } from "./CartDrawer";

/** Reads the cart cookie, so it must render inside <Suspense>. */
export async function CartButton() {
  if (!isShopifyConfigured()) return null;
  let cart = null;
  try {
    cart = await getCart();
  } catch (error) {
    // Let Next.js handle its own control-flow signals (prerender bail-out, redirects).
    unstable_rethrow(error);
    // A Shopify outage shouldn't break every page's header.
    console.error("[shop] could not load cart", error);
  }
  const checkoutUrl = cart ? safeCheckoutUrl(cart.checkoutUrl) : null;
  return <CartDrawer cart={cart} checkoutUrl={checkoutUrl} />;
}
