#!/usr/bin/env node
/**
 * Minimal Storefront API mock for local development and testing.
 *
 *   pnpm --filter @andremcmade/web shop:mock          # http://localhost:4010/graphql
 *
 * Then run the site with:
 *   SHOPIFY_STORE_DOMAIN=mock.myshopify.com SHOPIFY_STOREFRONT_PRIVATE_TOKEN=mock \
 *   SHOPIFY_STOREFRONT_ENDPOINT=http://localhost:4010/graphql pnpm dev
 *
 * It answers only the operations the site sends (matched by operation name),
 * keeps carts in memory, and serves placeholder product images as SVG.
 */
import { createServer } from "node:http";

const PORT = Number(process.env.MOCK_PORT ?? 4010);
const ORIGIN = `http://localhost:${PORT}`;
const usd = (amount) => ({ amount: amount.toFixed(1), currencyCode: "USD" });
const img = (name, alt) => ({ url: `${ORIGIN}/img/${name}.svg`, altText: alt, width: 1200, height: 1200 });

const PALETTE = { ink: "#12151a", lake: "#145f73", amber: "#b45309", concrete: "#e6e9ee" };

function product({ id, handle, title, type, price, sizes, colors, soldOut = [], description }) {
  const variants = [];
  let n = 1;
  for (const color of colors) {
    for (const size of sizes) {
      const vid = `gid://shopify/ProductVariant/${id}${String(n++).padStart(2, "0")}`;
      const opts = [];
      if (colors.length > 1 || color !== "Default") opts.push({ name: "Color", value: color });
      if (sizes.length > 1 || size !== "Default Title") opts.push({ name: "Size", value: size });
      variants.push({
        id: vid,
        title: opts.length ? opts.map((o) => o.value).join(" / ") : "Default Title",
        availableForSale: !soldOut.includes(`${color}/${size}`),
        selectedOptions: opts.length ? opts : [{ name: "Title", value: "Default Title" }],
        price: usd(price),
        compareAtPrice: null,
        image: null,
      });
    }
  }
  const options = [];
  if (colors.length > 1 || colors[0] !== "Default") options.push({ name: "Color", optionValues: colors.map((name) => ({ name })) });
  if (sizes.length > 1 || sizes[0] !== "Default Title") options.push({ name: "Size", optionValues: sizes.map((name) => ({ name })) });
  if (!options.length) options.push({ name: "Title", optionValues: [{ name: "Default Title" }] });
  return {
    id: `gid://shopify/Product/${id}`,
    handle,
    title,
    availableForSale: variants.some((v) => v.availableForSale),
    featuredImage: img(handle, `${title}, front`),
    priceRange: { minVariantPrice: usd(price), maxVariantPrice: usd(price) },
    description,
    productType: type,
    vendor: "andremcmade",
    seo: { title: null, description: null },
    images: { nodes: [img(handle, `${title}, front`), img(`${handle}-detail`, `${title}, print detail`)] },
    options,
    variants: { nodes: variants },
  };
}

const PRODUCTS = [
  product({ id: 101, handle: "signal-tee", title: "Signal Tee", type: "T-shirt", price: 32, sizes: ["S", "M", "L", "XL"], colors: ["Ink", "Lake"], soldOut: ["Lake/XL"], description: "Heavyweight cotton tee with the andremcmade signal mark.\n\nPrinted to order in the US." }),
  product({ id: 102, handle: "build-log-hoodie", title: "Build Log Hoodie", type: "Hoodie", price: 58, sizes: ["S", "M", "L", "XL"], colors: ["Ink"], description: "Midweight fleece hoodie. Back print: a build log that never ends." }),
  product({ id: 103, handle: "am-dad-hat", title: "AM Dad Hat", type: "Hat", price: 28, sizes: ["Default Title"], colors: ["Default"], description: "Embroidered AM monogram on an unstructured cotton cap." }),
  product({ id: 104, handle: "lake-desk-mat", title: "Lake Desk Mat", type: "Desk mat", price: 30, sizes: ["Default Title"], colors: ["Default"], description: "Large stitched-edge desk mat in lake blue." }),
  product({ id: 105, handle: "sticker-pack", title: "Sticker Pack", type: "Stickers", price: 8, sizes: ["Default Title"], colors: ["Default"], description: "Five vinyl stickers." }),
  product({ id: 106, handle: "made-in-chicago-mug", title: "Made in Chicago Mug", type: "Mug", price: 18, sizes: ["Default Title"], colors: ["Default"], soldOut: ["Default/Default Title"], description: "11 oz ceramic mug." }),
];

const COLLECTIONS = [
  { handle: "frontpage", title: "Home page", description: "", products: PRODUCTS },
  { handle: "apparel", title: "Apparel", description: "Tees, hoodies and hats.", products: PRODUCTS.slice(0, 3) },
  { handle: "desk", title: "Desk", description: "For the workspace.", products: PRODUCTS.slice(3) },
];

const POLICY = (title, handle) => ({
  title,
  handle,
  body: `<h2>${title}</h2><p>Sample ${title.toLowerCase()} text for local testing.</p><ul><li>Point one</li><li>Point two &amp; three</li></ul>`,
  url: `https://mock.myshopify.com/policies/${handle}`,
});

const card = ({ id, handle, title, availableForSale, featuredImage, priceRange }) => ({ id, handle, title, availableForSale, featuredImage, priceRange });
const carts = new Map();
let cartSeq = 1;
let lineSeq = 1;

function variantById(id) {
  for (const p of PRODUCTS) {
    const v = p.variants.nodes.find((x) => x.id === id);
    if (v) return { p, v };
  }
  return null;
}

function cartView(cart) {
  const nodes = cart.lines.map((l) => {
    const { p, v } = variantById(l.merchandiseId);
    return {
      id: l.id,
      quantity: l.quantity,
      cost: { totalAmount: usd(Number(v.price.amount) * l.quantity) },
      merchandise: { id: v.id, title: v.title, image: v.image, selectedOptions: v.selectedOptions, product: { handle: p.handle, title: p.title, featuredImage: p.featuredImage } },
    };
  });
  const subtotal = nodes.reduce((s, n) => s + Number(n.cost.totalAmount.amount), 0);
  return {
    id: cart.id,
    checkoutUrl: `https://mock.myshopify.com/cart/c/${cart.id.split("/").pop()}`,
    totalQuantity: cart.lines.reduce((s, l) => s + l.quantity, 0),
    cost: { subtotalAmount: usd(subtotal), totalAmount: usd(subtotal) },
    lines: { nodes },
  };
}

function addLines(cart, lines) {
  for (const { merchandiseId, quantity } of lines) {
    const hit = variantById(merchandiseId);
    if (!hit) return [{ field: ["lines"], message: "The merchandise does not exist." }];
    if (!hit.v.availableForSale) return [{ field: ["lines"], message: "This item is sold out." }];
    const existing = cart.lines.find((l) => l.merchandiseId === merchandiseId);
    if (existing) existing.quantity += quantity;
    else cart.lines.push({ id: `gid://shopify/CartLine/${lineSeq++}`, merchandiseId, quantity });
  }
  return [];
}

const handlers = {
  Products: ({ first }) => ({ products: { nodes: PRODUCTS.slice(0, first).map(card) } }),
  Collections: () => ({ collections: { nodes: COLLECTIONS.map(({ handle, title, description }) => ({ handle, title, description })) } }),
  Collection: ({ handle }) => {
    const c = COLLECTIONS.find((x) => x.handle === handle);
    return { collection: c ? { handle: c.handle, title: c.title, description: c.description, seo: { title: null, description: null }, products: { nodes: c.products.map(card) } } : null };
  },
  Product: ({ handle }) => ({ product: PRODUCTS.find((p) => p.handle === handle) ?? null }),
  Recommendations: ({ productId }) => ({ productRecommendations: PRODUCTS.filter((p) => p.id !== productId).slice(0, 3).map(card) }),
  Search: ({ query }) => ({ search: { nodes: PRODUCTS.filter((p) => p.title.toLowerCase().includes(query.toLowerCase())).map(card) } }),
  Policies: () => ({ shop: { refundPolicy: POLICY("Refund policy", "refund-policy"), privacyPolicy: POLICY("Privacy policy", "privacy-policy"), termsOfService: POLICY("Terms of service", "terms-of-service"), shippingPolicy: POLICY("Shipping policy", "shipping-policy") } }),
  Cart: ({ cartId }) => ({ cart: carts.has(cartId) ? cartView(carts.get(cartId)) : null }),
  CartCreate: ({ lines = [] }) => {
    const cart = { id: `gid://shopify/Cart/mock${cartSeq++}?key=abc123`, lines: [] };
    const userErrors = addLines(cart, lines);
    if (!userErrors.length) carts.set(cart.id, cart);
    return { cartCreate: { cart: userErrors.length ? null : cartView(cart), userErrors } };
  },
  CartLinesAdd: ({ cartId, lines }) => {
    const cart = carts.get(cartId);
    if (!cart) return { cartLinesAdd: { cart: null, userErrors: [] } };
    const userErrors = addLines(cart, lines);
    return { cartLinesAdd: { cart: cartView(cart), userErrors } };
  },
  CartLinesUpdate: ({ cartId, lines }) => {
    const cart = carts.get(cartId);
    if (!cart) return { cartLinesUpdate: { cart: null, userErrors: [{ field: null, message: "Cart not found." }] } };
    for (const { id, quantity } of lines) {
      const line = cart.lines.find((l) => l.id === id);
      if (line) line.quantity = quantity;
    }
    cart.lines = cart.lines.filter((l) => l.quantity > 0);
    return { cartLinesUpdate: { cart: cartView(cart), userErrors: [] } };
  },
  CartLinesRemove: ({ cartId, lineIds }) => {
    const cart = carts.get(cartId);
    if (!cart) return { cartLinesRemove: { cart: null, userErrors: [{ field: null, message: "Cart not found." }] } };
    cart.lines = cart.lines.filter((l) => !lineIds.includes(l.id));
    return { cartLinesRemove: { cart: cartView(cart), userErrors: [] } };
  },
};

function svg(name) {
  const detail = name.endsWith("-detail");
  const label = name.replace(/-detail$/, "").replace(/-/g, " ").toUpperCase();
  const bg = detail ? PALETTE.lake : PALETTE.concrete;
  const fg = detail ? PALETTE.concrete : PALETTE.ink;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200"><rect width="1200" height="1200" fill="${bg}"/><rect x="300" y="300" width="600" height="600" rx="40" fill="none" stroke="${PALETTE.amber}" stroke-width="24"/><text x="600" y="620" font-family="sans-serif" font-size="64" font-weight="700" text-anchor="middle" fill="${fg}">${label}</text></svg>`;
}

createServer((req, res) => {
  if (req.method === "GET" && req.url?.startsWith("/img/")) {
    const name = req.url.slice(5).replace(/\.svg$/, "").replace(/[^a-z0-9-]/g, "");
    res.writeHead(200, { "Content-Type": "image/svg+xml" });
    return res.end(svg(name));
  }
  if (req.method !== "POST" || req.url !== "/graphql") {
    res.writeHead(404);
    return res.end();
  }
  if (!req.headers["shopify-storefront-private-token"]) {
    res.writeHead(401, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ errors: [{ message: "Missing private token" }] }));
  }
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const { query, variables = {} } = JSON.parse(body);
    const op = /(?:query|mutation)\s+(\w+)/.exec(query)?.[1];
    const handler = handlers[op];
    res.writeHead(200, { "Content-Type": "application/json" });
    if (!handler) return res.end(JSON.stringify({ errors: [{ message: `Mock has no handler for ${op}` }] }));
    res.end(JSON.stringify({ data: handler(variables) }));
  });
}).listen(PORT, () => console.log(`Storefront mock on ${ORIGIN}/graphql`));
