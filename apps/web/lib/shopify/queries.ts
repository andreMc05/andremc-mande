/** Storefront API GraphQL documents. Fields here must match ./schemas.ts. */

const IMAGE = /* GraphQL */ `
  fragment ImageFields on Image {
    url
    altText
    width
    height
  }
`;

const MONEY = /* GraphQL */ `
  fragment MoneyFields on MoneyV2 {
    amount
    currencyCode
  }
`;

const PRODUCT_CARD = /* GraphQL */ `
  fragment ProductCardFields on Product {
    id
    handle
    title
    availableForSale
    featuredImage { ...ImageFields }
    priceRange {
      minVariantPrice { ...MoneyFields }
      maxVariantPrice { ...MoneyFields }
    }
  }
  ${IMAGE}
  ${MONEY}
`;

export const PRODUCTS_QUERY = /* GraphQL */ `
  query Products($first: Int!) {
    products(first: $first, sortKey: CREATED_AT, reverse: true) {
      nodes { ...ProductCardFields }
    }
  }
  ${PRODUCT_CARD}
`;

export const COLLECTIONS_QUERY = /* GraphQL */ `
  query Collections {
    collections(first: 20, sortKey: TITLE) {
      nodes { handle title description }
    }
  }
`;

export const COLLECTION_QUERY = /* GraphQL */ `
  query Collection($handle: String!) {
    collection(handle: $handle) {
      handle
      title
      description
      seo { title description }
      products(first: 48) {
        nodes { ...ProductCardFields }
      }
    }
  }
  ${PRODUCT_CARD}
`;

export const PRODUCT_QUERY = /* GraphQL */ `
  query Product($handle: String!) {
    product(handle: $handle) {
      ...ProductCardFields
      description
      productType
      vendor
      seo { title description }
      images(first: 10) { nodes { ...ImageFields } }
      options { name optionValues { name } }
      variants(first: 100) {
        nodes {
          id
          title
          availableForSale
          selectedOptions { name value }
          price { ...MoneyFields }
          compareAtPrice { ...MoneyFields }
          image { ...ImageFields }
        }
      }
    }
  }
  ${PRODUCT_CARD}
`;

export const RECOMMENDATIONS_QUERY = /* GraphQL */ `
  query Recommendations($productId: ID!) {
    productRecommendations(productId: $productId) {
      ...ProductCardFields
    }
  }
  ${PRODUCT_CARD}
`;

export const SEARCH_QUERY = /* GraphQL */ `
  query Search($query: String!) {
    search(query: $query, first: 24, types: [PRODUCT]) {
      nodes {
        ... on Product { ...ProductCardFields }
      }
    }
  }
  ${PRODUCT_CARD}
`;

const POLICY = /* GraphQL */ `
  fragment PolicyFields on ShopPolicy {
    title
    handle
    body
    url
  }
`;

export const POLICIES_QUERY = /* GraphQL */ `
  query Policies {
    shop {
      refundPolicy { ...PolicyFields }
      privacyPolicy { ...PolicyFields }
      termsOfService { ...PolicyFields }
      shippingPolicy { ...PolicyFields }
    }
  }
  ${POLICY}
`;

const CART = /* GraphQL */ `
  fragment CartFields on Cart {
    id
    checkoutUrl
    totalQuantity
    cost {
      subtotalAmount { ...MoneyFields }
      totalAmount { ...MoneyFields }
    }
    lines(first: 100) {
      nodes {
        id
        quantity
        cost { totalAmount { ...MoneyFields } }
        merchandise {
          ... on ProductVariant {
            id
            title
            image { ...ImageFields }
            selectedOptions { name value }
            product {
              handle
              title
              featuredImage { ...ImageFields }
            }
          }
        }
      }
    }
  }
  ${IMAGE}
  ${MONEY}
`;

export const CART_QUERY = /* GraphQL */ `
  query Cart($cartId: ID!) {
    cart(id: $cartId) { ...CartFields }
  }
  ${CART}
`;

export const CART_CREATE_MUTATION = /* GraphQL */ `
  mutation CartCreate($lines: [CartLineInput!]) {
    cartCreate(input: { lines: $lines }) {
      cart { ...CartFields }
      userErrors { field message }
    }
  }
  ${CART}
`;

export const CART_LINES_ADD_MUTATION = /* GraphQL */ `
  mutation CartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
    cartLinesAdd(cartId: $cartId, lines: $lines) {
      cart { ...CartFields }
      userErrors { field message }
    }
  }
  ${CART}
`;

export const CART_LINES_UPDATE_MUTATION = /* GraphQL */ `
  mutation CartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
    cartLinesUpdate(cartId: $cartId, lines: $lines) {
      cart { ...CartFields }
      userErrors { field message }
    }
  }
  ${CART}
`;

export const CART_LINES_REMOVE_MUTATION = /* GraphQL */ `
  mutation CartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
    cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
      cart { ...CartFields }
      userErrors { field message }
    }
  }
  ${CART}
`;
