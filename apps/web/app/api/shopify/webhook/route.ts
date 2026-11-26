import { createHmac, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { PRODUCTS_TAG } from "@/lib/shopify/catalog";
import { shopifyConfig } from "@/lib/shopify/config";

/**
 * Shopify webhook → cache refresh.
 * Subscribe in Shopify admin (Settings → Notifications → Webhooks, JSON format)
 * to the topics below, pointing at https://andremcmade.com/api/shopify/webhook.
 * The signing secret shown there goes in SHOPIFY_WEBHOOK_SECRET.
 */
const TOPICS = new Set([
  "products/create",
  "products/update",
  "products/delete",
  "collections/create",
  "collections/update",
  "collections/delete",
  "inventory_levels/update",
  "shop/update",
]);

const MAX_BODY_BYTES = 1_000_000;

function validSignature(body: string, header: string | null, secret: string) {
  if (!header) return false;
  const expected = createHmac("sha256", secret).update(body, "utf8").digest();
  let received: Buffer;
  try {
    received = Buffer.from(header, "base64");
  } catch {
    return false;
  }
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export async function POST(request: Request) {
  const secret = shopifyConfig.webhookSecret;
  if (!secret) return new Response("Webhook not configured", { status: 503 });

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) return new Response("Payload too large", { status: 413 });

  const body = await request.text();
  if (body.length > MAX_BODY_BYTES) return new Response("Payload too large", { status: 413 });

  if (!validSignature(body, request.headers.get("x-shopify-hmac-sha256"), secret)) {
    return new Response("Invalid signature", { status: 401 });
  }

  const topic = request.headers.get("x-shopify-topic") ?? "";
  if (!TOPICS.has(topic)) {
    // Acknowledge so Shopify doesn't retry, but do nothing.
    return Response.json({ ok: true, ignored: topic });
  }

  revalidateTag(PRODUCTS_TAG, "max");
  return Response.json({ ok: true, revalidated: PRODUCTS_TAG });
}
