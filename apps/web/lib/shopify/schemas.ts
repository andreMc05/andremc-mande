import { z } from "zod";

/**
 * Zod schemas for every Storefront API response the site uses.
 * Responses are parsed, not trusted: an unexpected shape fails loudly on the
 * server instead of rendering half a page.
 */

export const moneySchema = z.object({
  amount: z.string(),
  currencyCode: z.string().length(3),
});
export type Money = z.infer<typeof moneySchema>;

export const imageSchema = z.object({
  url: z.url(),
  altText: z.string().nullable(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
});
export type ShopImage = z.infer<typeof imageSchema>;

const selectedOptionSchema = z.object({ name: z.string(), value: z.string() });

export const productCardSchema = z.object({
  id: z.string(),
  handle: z.string(),
  title: z.string(),
  availableForSale: z.boolean(),
  featuredImage: imageSchema.nullable(),
  priceRange: z.object({
    minVariantPrice: moneySchema,
    maxVariantPrice: moneySchema,
  }),
});
export type ProductCard = z.infer<typeof productCardSchema>;

export const variantSchema = z.object({
  id: z.string(),
  title: z.string(),
  availableForSale: z.boolean(),
  selectedOptions: z.array(selectedOptionSchema),
  price: moneySchema,
  compareAtPrice: moneySchema.nullable(),
  image: imageSchema.nullable(),
});
export type ProductVariant = z.infer<typeof variantSchema>;

export const productSchema = productCardSchema.extend({
  description: z.string(),
  productType: z.string(),
  vendor: z.string(),
  seo: z.object({ title: z.string().nullable(), description: z.string().nullable() }),
  images: z.object({ nodes: z.array(imageSchema) }),
  options: z.array(
    z.object({
      name: z.string(),
      optionValues: z.array(z.object({ name: z.string() })),
    }),
  ),
  variants: z.object({ nodes: z.array(variantSchema) }),
});
export type Product = z.infer<typeof productSchema>;

export const collectionSummarySchema = z.object({
  handle: z.string(),
  title: z.string(),
  description: z.string(),
});
export type CollectionSummary = z.infer<typeof collectionSummarySchema>;

export const collectionSchema = collectionSummarySchema.extend({
  seo: z.object({ title: z.string().nullable(), description: z.string().nullable() }),
  products: z.object({ nodes: z.array(productCardSchema) }),
});
export type Collection = z.infer<typeof collectionSchema>;

export const policySchema = z.object({
  title: z.string(),
  handle: z.string(),
  body: z.string(),
  url: z.url(),
});
export type ShopPolicy = z.infer<typeof policySchema>;

export const cartLineSchema = z.object({
  id: z.string(),
  quantity: z.number().int().nonnegative(),
  cost: z.object({ totalAmount: moneySchema }),
  merchandise: z.object({
    id: z.string(),
    title: z.string(),
    image: imageSchema.nullable(),
    selectedOptions: z.array(selectedOptionSchema),
    product: z.object({
      handle: z.string(),
      title: z.string(),
      featuredImage: imageSchema.nullable(),
    }),
  }),
});
export type CartLine = z.infer<typeof cartLineSchema>;

export const cartSchema = z.object({
  id: z.string(),
  checkoutUrl: z.url(),
  totalQuantity: z.number().int().nonnegative(),
  cost: z.object({ subtotalAmount: moneySchema, totalAmount: moneySchema }),
  lines: z.object({ nodes: z.array(cartLineSchema) }),
});
export type Cart = z.infer<typeof cartSchema>;

export const userErrorsSchema = z.array(
  z.object({ field: z.array(z.string()).nullable(), message: z.string() }),
);
