# How to run andremcmade.com locally

## Prerequisites

- **Node.js** 20+ (22 works)
- **pnpm** 12+ (`corepack enable` or [pnpm install](https://pnpm.io/installation))

From the repo root (`andremcmade/`):

```bash
pnpm install
```

---

## Start the app (dev)

```bash
pnpm dev
```

Open **http://localhost:3000**.

That runs the Next.js app in `apps/web` with hot reload. Leave the terminal open while you work.

### Useful local URLs

| Path | Page |
|------|------|
| `/` | Home |
| `/projects` | Project index |
| `/projects/<slug>` | Project case study |
| `/skills` | Skills (from resume) |
| `/blog/dev` | Dev blog |
| `/blog/dev/<slug>` | Dev post |
| `/blog/music` | Music blog (stub) |
| `/shop` | Shop (stub) |
| `/contact` | Contact form |
| `/uses` | Uses / Stack (stub) |

---

## Stop the app

In the terminal where `pnpm dev` is running:

1. Focus that terminal
2. Press **`Ctrl + C`** (macOS: **Control + C**)

That stops the Next.js dev server. Closing the terminal window also stops it.

If a process is stuck on port 3000:

```bash
lsof -i :3000
kill <PID>
```

Or force:

```bash
kill -9 <PID>
```

---

## Production build (local smoke test)

```bash
pnpm build
pnpm start
```

- `pnpm build` — compiles the site
- `pnpm start` — serves the production build at **http://localhost:3000**

Stop with **`Ctrl + C`** the same way.

---

## Content & assets

| What | Where |
|------|--------|
| Project MDX | `content/projects/*.mdx` |
| Dev blog MDX | `content/blog-dev/*.mdx` |
| Skills JSON | `content/skills/skills.json` |
| Project images | `apps/web/public/images/projects/` |
| Blog images | `apps/web/public/images/blog/` |
| Resume PDF | `apps/web/public/resume/` |

Cover images: prefer **1600×900 (16:9)**. Point `coverImage` in MDX frontmatter at `/images/projects/<file>` or `/images/blog/<file>`.

### New dev blog post

1. Duplicate `content/blog-dev/sample-dev-post-template.mdx`
2. Rename to match your `slug` (e.g. `my-post-title.mdx`)
3. Fill frontmatter (`coverImageAlt` is required)
4. Set `draft: true` until ready; `draft: false` publishes to `/blog/dev`
5. Optional: `relatedProjects` uses project slugs from `content/projects/`

After editing MDX/JSON, refresh the browser. If a page looks stale, restart `pnpm dev`.

---

## Shop (headless Shopify + Printify)

The shop lives under `/shop` and talks to Shopify's Storefront API from the server only.
Without Shopify env vars it shows a "shop opens soon" page, so local dev works with no setup.

### Env vars (`apps/web/.env.local` and Vercel)

| Key | Where to find it |
|-----|------------------|
| `SHOPIFY_STORE_DOMAIN` | `your-store.myshopify.com` |
| `SHOPIFY_STOREFRONT_PRIVATE_TOKEN` | Shopify admin → Headless channel → your storefront → **private** token |
| `SHOPIFY_API_VERSION` | Defaults to `2026-10` |
| `SHOPIFY_CHECKOUT_DOMAIN` | Your checkout subdomain, e.g. `checkout.andremcmade.com` |
| `SHOPIFY_WEBHOOK_SECRET` | Settings → Notifications → Webhooks (signing secret) |

Never prefix these with `NEXT_PUBLIC_`. No Shopify token is sent to the browser.

### Run against a local mock (no Shopify account needed)

```bash
# terminal 1
pnpm --filter @andremcmade/web shop:mock      # http://localhost:4010/graphql

# terminal 2
SHOPIFY_STORE_DOMAIN=mock.myshopify.com \
SHOPIFY_STOREFRONT_PRIVATE_TOKEN=mock \
SHOPIFY_STOREFRONT_ENDPOINT=http://localhost:4010/graphql \
pnpm dev
```

The mock has six sample products, two collections, policies and an in-memory cart.
`SHOPIFY_STOREFRONT_ENDPOINT` is refused unless it points at localhost.

### Shopify admin setup

1. Install the **Headless** sales channel and create a storefront; copy the private token.
2. In the Headless channel, make every product available to it (Printify publishes to Online Store by default).
3. Webhooks (JSON) → `https://andremcmade.com/api/shopify/webhook` for `products/*`, `collections/*`, `inventory_levels/update`. Edits then show on the site within seconds.
4. Domains: connect `checkout.andremcmade.com` and make it Shopify's **primary** domain.
   `andremcmade.com` itself stays on Vercel. If Shopify's primary domain is `andremcmade.com`,
   checkout links point back at this site and 404.

### How it works

| Piece | File |
|-------|------|
| Storefront client (server-only, Zod-validated) | `apps/web/lib/shopify/` |
| Catalog reads, cached with `'use cache'` + tag `products` | `lib/shopify/catalog.ts` |
| Cart (httpOnly cookie `amm_cart`, never cached) | `lib/shopify/cart.ts`, `app/shop/actions.ts` |
| Cache refresh on Shopify changes (HMAC-verified) | `app/api/shopify/webhook/route.ts` |
| Pages | `app/shop/**` |

---

## Lint

```bash
pnpm lint
```

---

## Contact form

Locally, without `RESEND_API_KEY`, submissions are accepted and logged in the terminal.

To send real email:

1. Copy `.env.example` → `apps/web/.env.local` (or root `.env.local` if your tooling loads it)
2. Set `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, and `CONTACT_FROM_EMAIL`
3. Restart `pnpm dev`

On Vercel: **Settings → Environment Variables** — add the same three keys for Production (and Preview if you want to test there).

---

## Deploy (Vercel)

1. Root Directory: `apps/web`
2. Enable **Include source files outside of the Root Directory** (needed for `content/`)
3. Framework: Next.js
4. **Output Directory:** leave empty / override **off** (do not set `Next.js`)
5. Env (optional): `NEXT_PUBLIC_SITE_URL=https://andremcmade.com`
6. Domain: add in Vercel → Domains, then set A/CNAME at Register.com

See the project README for stack overview.
