import Link from "next/link";
import { getCollections } from "@/lib/shopify/catalog";

/** Collection links + product search. Search is a plain GET form: works without JS. */
export async function ShopNav({ current, query }: { current?: string; query?: string }) {
  const collections = await getCollections();
  return (
    <div className="flex flex-col gap-4 border-y border-line py-4 md:flex-row md:items-center md:justify-between">
      <nav aria-label="Shop collections">
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          <li>
            <Link
              href="/shop"
              aria-current={current === "all" ? "page" : undefined}
              className="inline-flex min-h-11 items-center rounded-sm border border-line px-3 font-display text-sm font-semibold no-underline hover:border-lake aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-bg-elevated"
            >
              All
            </Link>
          </li>
          {collections.map((c) => (
            <li key={c.handle}>
              <Link
                href={`/shop/collections/${c.handle}`}
                aria-current={current === c.handle ? "page" : undefined}
                className="inline-flex min-h-11 items-center rounded-sm border border-line px-3 font-display text-sm font-semibold no-underline hover:border-lake aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-bg-elevated"
              >
                {c.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <form role="search" action="/shop/search" className="flex gap-2">
        <label htmlFor="shop-search" className="sr-only">
          Search products
        </label>
        <input
          id="shop-search"
          name="q"
          type="search"
          defaultValue={query}
          maxLength={100}
          placeholder="Search products"
          className="min-h-11 w-full rounded-sm border border-line bg-bg-elevated px-3 text-base md:w-56"
        />
        <button
          type="submit"
          className="min-h-11 rounded-sm border border-ink bg-ink px-4 font-display text-sm font-semibold text-bg-elevated hover:bg-lake hover:border-lake"
        >
          Search
        </button>
      </form>
    </div>
  );
}

export function ShopNavSkeleton() {
  return <div aria-hidden="true" className="h-[4.75rem] border-y border-line" />;
}
