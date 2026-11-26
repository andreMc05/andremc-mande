import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPolicies, POLICY_HANDLES, type PolicyHandle } from "@/lib/shopify/catalog";
import { htmlToParagraphs } from "@/lib/shopify/format";

type Props = PageProps<"/shop/policies/[policy]">;

const TITLES: Record<PolicyHandle, string> = {
  "shipping-policy": "Shipping policy",
  "refund-policy": "Refund policy",
  "privacy-policy": "Privacy policy",
  "terms-of-service": "Terms of service",
};

function isPolicy(value: string): value is PolicyHandle {
  return (POLICY_HANDLES as readonly string[]).includes(value);
}

export function generateStaticParams() {
  return POLICY_HANDLES.map((policy) => ({ policy }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { policy } = await params;
  if (!isPolicy(policy)) return {};
  return { title: TITLES[policy], alternates: { canonical: `/shop/policies/${policy}` } };
}

export default async function PolicyPage({ params }: Props) {
  const { policy } = await params;
  if (!isPolicy(policy)) notFound();
  const policies = await getPolicies();
  const doc = policies[policy];

  return (
    <article className="page-shell max-w-3xl pb-20">
      <header className="py-16 md:py-20">
        <p className="m-0 font-mono text-xs font-medium uppercase tracking-[0.14em] text-lake">Shop policies</p>
        <h1 className="mt-3 mb-0 text-balance text-4xl md:text-5xl">{doc?.title ?? TITLES[policy]}</h1>
      </header>
      {doc ? (
        // Policy HTML is reduced to text: nothing from Shopify is rendered as markup.
        htmlToParagraphs(doc.body).map((p, i) => (
          <p key={i} className="mt-0 mb-4 max-w-prose">
            {p}
          </p>
        ))
      ) : (
        <p className="m-0 text-ink-muted">This policy will be published before the shop opens.</p>
      )}
    </article>
  );
}
