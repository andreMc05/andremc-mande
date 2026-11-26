import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { shopifyFetch } from "./client";
import { isShopifyConfigured } from "./config";
import {
  COLLECTION_QUERY,
  COLLECTIONS_QUERY,
  POLICIES_QUERY,
  PRODUCT_QUERY,
  PRODUCTS_QUERY,
  RECOMMENDATIONS_QUERY,
  SEARCH_QUERY,
} from "./queries";
import {
  collectionSchema,
  collectionSummarySchema,
  policySchema,
  productCardSchema,
  productSchema,
  type ShopPolicy,
} from "./schemas";

/**
 * Catalog reads. Cached with Cache Components and tagged `products`, so the
 * Shopify webhook (app/api/shopify/webhook) can invalidate them on change.
 */
export const PRODUCTS_TAG = "products";

const handleSchema = z.string().regex(/^[a-z0-9][a-z0-9-]{0,254}$/);

function validHandle(handle: string) {
  return handleSchema.safeParse(handle).success;
}

export async function getProducts(first = 24) {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");
  if (!isShopifyConfigured()) return [];

  const data = await shopifyFetch({
    query: PRODUCTS_QUERY,
    variables: { first },
    schema: z.object({ products: z.object({ nodes: z.array(productCardSchema) }) }),
  });
  return data.products.nodes;
}

export async function getCollections() {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");
  if (!isShopifyConfigured()) return [];

  const data = await shopifyFetch({
    query: COLLECTIONS_QUERY,
    schema: z.object({ collections: z.object({ nodes: z.array(collectionSummarySchema) }) }),
  });
  // Shopify's default "Home page" collection is an internal grouping, not a browsable one.
  return data.collections.nodes.filter((c) => c.handle !== "frontpage");
}

export async function getCollection(handle: string) {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");
  if (!isShopifyConfigured() || !validHandle(handle)) return null;

  const data = await shopifyFetch({
    query: COLLECTION_QUERY,
    variables: { handle },
    schema: z.object({ collection: collectionSchema.nullable() }),
  });
  return data.collection;
}

export async function getProduct(handle: string) {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");
  if (!isShopifyConfigured() || !validHandle(handle)) return null;

  const data = await shopifyFetch({
    query: PRODUCT_QUERY,
    variables: { handle },
    schema: z.object({ product: productSchema.nullable() }),
  });
  return data.product;
}

export async function getRecommendations(productId: string) {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("hours");
  if (!isShopifyConfigured()) return [];

  const data = await shopifyFetch({
    query: RECOMMENDATIONS_QUERY,
    variables: { productId },
    schema: z.object({ productRecommendations: z.array(productCardSchema).nullable() }),
  });
  return (data.productRecommendations ?? []).slice(0, 4);
}

export async function searchProducts(query: string) {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("minutes");
  const q = query.trim().slice(0, 100);
  if (!isShopifyConfigured() || !q) return [];

  const data = await shopifyFetch({
    query: SEARCH_QUERY,
    variables: { query: q },
    // Non-product nodes come back as {} and are dropped.
    schema: z.object({
      search: z.object({ nodes: z.array(z.union([productCardSchema, z.object({})])) }),
    }),
  });
  return data.search.nodes.filter((n): n is z.infer<typeof productCardSchema> => "handle" in n);
}

export const POLICY_HANDLES = [
  "shipping-policy",
  "refund-policy",
  "privacy-policy",
  "terms-of-service",
] as const;
export type PolicyHandle = (typeof POLICY_HANDLES)[number];

export async function getPolicies(): Promise<Partial<Record<PolicyHandle, ShopPolicy>>> {
  "use cache";
  cacheTag(PRODUCTS_TAG);
  cacheLife("days");
  if (!isShopifyConfigured()) return {};

  const data = await shopifyFetch({
    query: POLICIES_QUERY,
    schema: z.object({
      shop: z.object({
        refundPolicy: policySchema.nullable(),
        privacyPolicy: policySchema.nullable(),
        termsOfService: policySchema.nullable(),
        shippingPolicy: policySchema.nullable(),
      }),
    }),
  });
  const { shop } = data;
  return {
    ...(shop.shippingPolicy && { "shipping-policy": shop.shippingPolicy }),
    ...(shop.refundPolicy && { "refund-policy": shop.refundPolicy }),
    ...(shop.privacyPolicy && { "privacy-policy": shop.privacyPolicy }),
    ...(shop.termsOfService && { "terms-of-service": shop.termsOfService }),
  };
}
