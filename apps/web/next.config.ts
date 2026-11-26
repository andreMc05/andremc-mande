import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const appDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(appDir, "../..");

const isDev = process.env.NODE_ENV !== "production";

// Local Storefront mock (see scripts/shopify-mock.mjs) serves images from localhost.
const mockOrigin = process.env.SHOPIFY_STOREFRONT_ENDPOINT
  ? new URL(process.env.SHOPIFY_STOREFRONT_ENDPOINT)
  : null;
const localMock = mockOrigin && ["localhost", "127.0.0.1"].includes(mockOrigin.hostname) ? mockOrigin : null;

/**
 * Security headers for every route.
 * script-src keeps 'unsafe-inline' because Next's prerendered (PPR) pages carry
 * inline bootstrap scripts; nonces would force every page to render per request.
 * Card data never touches this origin: checkout is hosted by Shopify.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https://cdn.shopify.com${localMock ? ` ${localMock.origin}` : ""}`,
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Include monorepo MDX when deploying with Root Directory = apps/web
  outputFileTracingRoot: repoRoot,
  outputFileTracingIncludes: {
    "/*": ["../../content/**/*"],
    "/skills": ["../../content/skills/**/*"],
    "/projects": ["../../content/projects/**/*"],
    "/projects/[slug]": ["../../content/projects/**/*"],
    "/blog/dev": ["../../content/blog-dev/**/*"],
    "/blog/dev/[slug]": ["../../content/blog-dev/**/*"],
  },
  images: {
    // Project covers are in-repo SVGs for now; swap to photos later.
    dangerouslyAllowSVG: true,
    contentDispositionType: "inline",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    // Only true while testing against the localhost mock.
    dangerouslyAllowLocalIP: Boolean(localMock),
    // Product images from Shopify's CDN (and a local mock when testing).
    remotePatterns: [
      { protocol: "https", hostname: "cdn.shopify.com", pathname: "/**" },
      ...(localMock
        ? [{ protocol: localMock.protocol.replace(":", "") as "http" | "https", hostname: localMock.hostname, port: localMock.port, pathname: "/**" }]
        : []),
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
