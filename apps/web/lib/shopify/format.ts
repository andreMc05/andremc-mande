import type { Money } from "./schemas";

const formatters = new Map<string, Intl.NumberFormat>();

export function formatMoney({ amount, currencyCode }: Money) {
  let f = formatters.get(currencyCode);
  if (!f) {
    f = new Intl.NumberFormat("en-US", { style: "currency", currency: currencyCode });
    formatters.set(currencyCode, f);
  }
  return f.format(Number(amount));
}

export function formatPriceRange(min: Money, max: Money) {
  return min.amount === max.amount
    ? formatMoney(min)
    : `From ${formatMoney(min)}`;
}

/** Split Shopify plain-text descriptions into paragraphs (no HTML is rendered). */
export function paragraphs(text: string) {
  return text
    .split(/\n{2,}|\r\n\r\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** Turn Shopify policy HTML into plain paragraphs without rendering any markup. */
export function htmlToParagraphs(html: string) {
  const text = html
    .replace(/<\s*(br|\/p|\/div|\/h[1-6]|\/li)\s*\/?>/gi, "\n\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
  return paragraphs(text);
}
