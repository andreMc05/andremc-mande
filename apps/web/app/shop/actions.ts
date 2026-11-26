"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { addLine, CartError, removeLine, updateLine } from "@/lib/shopify/cart";
import { isShopifyConfigured } from "@/lib/shopify/config";

export type CartActionState = { ok: boolean; message: string } | null;

const variantId = z.string().regex(/^gid:\/\/shopify\/ProductVariant\/\d+$/);
const lineId = z.string().regex(/^gid:\/\/shopify\/CartLine\/[A-Za-z0-9_?=&-]+$/);
const quantity = z.coerce.number().int().min(0).max(20);

function failure(error: unknown): CartActionState {
  if (error instanceof CartError) return { ok: false, message: error.message };
  console.error("[shop] cart action failed", error);
  return { ok: false, message: "Something went wrong updating your cart. Please try again." };
}

export async function addToCart(_prev: CartActionState, formData: FormData): Promise<CartActionState> {
  if (!isShopifyConfigured()) return { ok: false, message: "The shop isn't open yet." };
  const parsed = z
    .object({ merchandiseId: variantId, quantity: quantity.min(1) })
    .safeParse({ merchandiseId: formData.get("merchandiseId"), quantity: formData.get("quantity") ?? 1 });
  if (!parsed.success) return { ok: false, message: "Choose an available option first." };

  try {
    await addLine(parsed.data.merchandiseId, parsed.data.quantity);
  } catch (error) {
    return failure(error);
  }
  refresh();
  return { ok: true, message: "Added to your cart." };
}

export async function updateCartLine(_prev: CartActionState, formData: FormData): Promise<CartActionState> {
  const parsed = z
    .object({ lineId, quantity })
    .safeParse({ lineId: formData.get("lineId"), quantity: formData.get("quantity") });
  if (!parsed.success) return { ok: false, message: "That quantity isn't valid." };

  try {
    if (parsed.data.quantity === 0) await removeLine(parsed.data.lineId);
    else await updateLine(parsed.data.lineId, parsed.data.quantity);
  } catch (error) {
    return failure(error);
  }
  refresh();
  return { ok: true, message: parsed.data.quantity === 0 ? "Item removed." : "Cart updated." };
}
