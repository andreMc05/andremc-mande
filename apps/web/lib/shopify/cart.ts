import "server-only";
import { cookies, headers } from "next/headers";
import { z } from "zod";
import { shopifyFetch } from "./client";
import { isShopifyConfigured } from "./config";
import {
  CART_CREATE_MUTATION,
  CART_LINES_ADD_MUTATION,
  CART_LINES_REMOVE_MUTATION,
  CART_LINES_UPDATE_MUTATION,
  CART_QUERY,
} from "./queries";
import { cartSchema, userErrorsSchema, type Cart } from "./schemas";

/**
 * Per-buyer cart. Never cached: it lives in Shopify, keyed by an ID kept in an
 * httpOnly cookie, so the browser never holds a token or talks to Shopify.
 */
export const CART_COOKIE = "amm_cart";
const CART_ID_PATTERN = /^gid:\/\/shopify\/Cart\/[A-Za-z0-9_-]+(\?key=[A-Za-z0-9]+)?$/;
const CART_MAX_AGE = 60 * 60 * 24 * 14; // 14 days

const mutationResult = z.object({ cart: cartSchema.nullable(), userErrors: userErrorsSchema });

export async function getCartId() {
  const id = (await cookies()).get(CART_COOKIE)?.value;
  return id && CART_ID_PATTERN.test(id) ? id : undefined;
}

async function buyerIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || undefined;
}

export async function getCart(): Promise<Cart | null> {
  if (!isShopifyConfigured()) return null;
  const cartId = await getCartId();
  if (!cartId) return null;

  const data = await shopifyFetch({
    query: CART_QUERY,
    variables: { cartId },
    schema: z.object({ cart: cartSchema.nullable() }),
    buyerIp: await buyerIp(),
  });
  // A completed or expired cart comes back null: treat it as empty.
  return data.cart;
}

async function setCartCookie(cartId: string) {
  (await cookies()).set(CART_COOKIE, cartId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: CART_MAX_AGE,
  });
}

function unwrap(result: z.infer<typeof mutationResult>): Cart {
  if (result.userErrors.length) throw new CartError(result.userErrors[0]!.message);
  if (!result.cart) throw new CartError("Cart is unavailable.");
  return result.cart;
}

export class CartError extends Error {}

export async function addLine(merchandiseId: string, quantity: number) {
  const ip = await buyerIp();
  const lines = [{ merchandiseId, quantity }];
  const cartId = await getCartId();

  if (cartId) {
    const data = await shopifyFetch({
      query: CART_LINES_ADD_MUTATION,
      variables: { cartId, lines },
      schema: z.object({ cartLinesAdd: mutationResult }),
      buyerIp: ip,
    });
    // An expired cart returns no cart: fall through and start a new one.
    if (data.cartLinesAdd.cart || data.cartLinesAdd.userErrors.length) {
      return unwrap(data.cartLinesAdd);
    }
  }

  const created = await shopifyFetch({
    query: CART_CREATE_MUTATION,
    variables: { lines },
    schema: z.object({ cartCreate: mutationResult }),
    buyerIp: ip,
  });
  const cart = unwrap(created.cartCreate);
  await setCartCookie(cart.id);
  return cart;
}

export async function updateLine(lineId: string, quantity: number) {
  const cartId = await getCartId();
  if (!cartId) throw new CartError("Your cart has expired.");
  const data = await shopifyFetch({
    query: CART_LINES_UPDATE_MUTATION,
    variables: { cartId, lines: [{ id: lineId, quantity }] },
    schema: z.object({ cartLinesUpdate: mutationResult }),
    buyerIp: await buyerIp(),
  });
  return unwrap(data.cartLinesUpdate);
}

export async function removeLine(lineId: string) {
  const cartId = await getCartId();
  if (!cartId) throw new CartError("Your cart has expired.");
  const data = await shopifyFetch({
    query: CART_LINES_REMOVE_MUTATION,
    variables: { cartId, lineIds: [lineId] },
    schema: z.object({ cartLinesRemove: mutationResult }),
    buyerIp: await buyerIp(),
  });
  return unwrap(data.cartLinesRemove);
}
