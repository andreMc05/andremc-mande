import "server-only";

/**
 * Shopify Storefront configuration, read from env on the server only.
 * Nothing here is exposed to the browser: there is no NEXT_PUBLIC_ Shopify value.
 */

const DEFAULT_API_VERSION = "2026-10";

function clean(value: string | undefined) {
  return value?.trim() || undefined;
}

export const shopifyConfig = {
  storeDomain: clean(process.env.SHOPIFY_STORE_DOMAIN),
  privateToken: clean(process.env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN),
  apiVersion: clean(process.env.SHOPIFY_API_VERSION) ?? DEFAULT_API_VERSION,
  /** Custom checkout host, e.g. checkout.andremcmade.com */
  checkoutDomain: clean(process.env.SHOPIFY_CHECKOUT_DOMAIN),
  webhookSecret: clean(process.env.SHOPIFY_WEBHOOK_SECRET),
  /** Local testing only: point at a mock Storefront API on localhost. */
  endpointOverride: clean(process.env.SHOPIFY_STOREFRONT_ENDPOINT),
};

export function isShopifyConfigured() {
  return Boolean(shopifyConfig.storeDomain && shopifyConfig.privateToken);
}

function isLocalhost(url: URL) {
  return url.hostname === "localhost" || url.hostname === "127.0.0.1";
}

export function storefrontEndpoint() {
  if (shopifyConfig.endpointOverride) {
    const url = new URL(shopifyConfig.endpointOverride);
    // Never let an override send the private token anywhere but this machine.
    if (!isLocalhost(url)) {
      throw new Error("SHOPIFY_STOREFRONT_ENDPOINT may only point at localhost.");
    }
    return url.toString();
  }
  const domain = shopifyConfig.storeDomain?.replace(/^https?:\/\//, "").replace(/\/+$/, "");
  return `https://${domain}/api/${shopifyConfig.apiVersion}/graphql.json`;
}

/**
 * Only send buyers to a checkout host we expect. Guards against a tampered or
 * misconfigured checkoutUrl (for example, the shop's primary domain pointing
 * back at this site, which would 404).
 */
export function safeCheckoutUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const local = shopifyConfig.endpointOverride && isLocalhost(url);
  if (url.protocol !== "https:" && !local) return null;

  const allowed = [shopifyConfig.storeDomain, shopifyConfig.checkoutDomain]
    .filter(Boolean)
    .map((host) => host!.replace(/^https?:\/\//, "").replace(/\/+$/, "").toLowerCase());
  const host = url.host.toLowerCase();
  if (local || allowed.includes(host) || host.endsWith(".myshopify.com")) return url.toString();
  return null;
}
