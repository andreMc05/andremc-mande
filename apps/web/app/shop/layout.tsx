import Link from "next/link";

const policyLinks = [
  { href: "/shop/policies/shipping-policy", label: "Shipping" },
  { href: "/shop/policies/refund-policy", label: "Refunds" },
  { href: "/shop/policies/privacy-policy", label: "Privacy" },
  { href: "/shop/policies/terms-of-service", label: "Terms" },
];

export default function ShopLayout({ children }: LayoutProps<"/shop">) {
  return (
    <>
      {children}
      <nav aria-label="Shop policies" className="page-shell border-t border-line py-6">
        <ul className="m-0 flex list-none flex-wrap gap-x-6 gap-y-2 p-0 font-display text-sm">
          {policyLinks.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="text-ink-muted no-underline hover:text-lake">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
