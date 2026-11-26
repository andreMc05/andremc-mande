import "server-only";
import type { z } from "zod";
import { shopifyConfig, storefrontEndpoint } from "./config";

export class ShopifyError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = "ShopifyError";
  }
}

type FetchOptions<S extends z.ZodType> = {
  query: string;
  variables?: Record<string, unknown>;
  /** Schema for the `data` object. */
  schema: S;
  /** Buyer IP, forwarded on cart calls so Shopify rate-limits per buyer, not per server. */
  buyerIp?: string;
};

/**
 * Server-only Storefront API call with the private token.
 * Caching is decided by the caller (`'use cache'` for catalog reads, none for carts).
 */
export async function shopifyFetch<S extends z.ZodType>({
  query,
  variables,
  schema,
  buyerIp,
}: FetchOptions<S>): Promise<z.infer<S>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    "Shopify-Storefront-Private-Token": shopifyConfig.privateToken ?? "",
  };
  if (buyerIp && buyerIp !== "unknown") headers["Shopify-Storefront-Buyer-IP"] = buyerIp;

  let response: Response;
  try {
    response = await fetch(storefrontEndpoint(), {
      method: "POST",
      headers,
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch (error) {
    throw new ShopifyError(`Storefront API unreachable: ${(error as Error).message}`);
  }

  if (!response.ok) {
    throw new ShopifyError(`Storefront API returned HTTP ${response.status}`, response.status);
  }

  const payload = (await response.json()) as { data?: unknown; errors?: { message: string }[] };
  if (payload.errors?.length) {
    throw new ShopifyError(payload.errors.map((e) => e.message).join("; "));
  }

  const parsed = schema.safeParse(payload.data);
  if (!parsed.success) {
    throw new ShopifyError(`Unexpected Storefront API response: ${parsed.error.message}`);
  }
  return parsed.data;
}
