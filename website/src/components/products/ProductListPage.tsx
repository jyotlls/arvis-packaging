"use client";

import Image from "next/image";
import Link from "next/link";
import { Eye } from "lucide-react";
import type { CatalogueProduct } from "../../data/paperProducts";
import { DEMO_PRODUCT_HREF } from "../../lib/site";
import { megaMenuItems } from "../MegaMenu";
import PageBanner from "../PageBanner";
import SiteShell from "../SiteShell";

type ProductListPageProps = {
  title: string;
  banner: string;
  eyebrow: string;
  heading: string;
  headingAccent: string;
  intro: string;
  /* route of this range; each product's detail page sits under it */
  basePath: string;
  products: CatalogueProduct[];
};

/* Product range page: one card per product, each linking to its detail page. */
export default function ProductListPage({
  title,
  banner,
  eyebrow,
  heading,
  headingAccent,
  intro,
  basePath,
  products,
}: ProductListPageProps) {
  return (
    <SiteShell>
      {({ openQuote }) => (
        <main>
          {/* PAGE BANNER */}
          <PageBanner title={title} image={banner} />

          {/* PRODUCT LIST */}
          <section className="pl-section" aria-labelledby="pl-title">
            <div className="pl-layout">
              {/* CATEGORY SIDEBAR: ranges without a page yet ("#") stay unclickable */}
              <nav className="pl-cats" aria-labelledby="pl-cats-title">
                <p className="pl-cats-title" id="pl-cats-title">
                  Categories
                </p>

                <ul>
                  {megaMenuItems.map((item) => (
                    <li key={item.id}>
                      {item.href === "#" ? (
                        <span className="pl-cat is-disabled" aria-disabled="true">
                          {item.title}
                        </span>
                      ) : (
                        <Link
                          className={`pl-cat${item.href === basePath ? " is-active" : ""}`}
                          href={item.href}
                          aria-current={item.href === basePath ? "page" : undefined}
                        >
                          {item.title}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>

              <div className="pl-main">
                <div className="pl-head">
                  <p className="eyebrow">
                    <span className="brand-lines"></span>
                    {eyebrow}
                  </p>
                  <h2 id="pl-title">
                    {heading} <br />
                    <em>{headingAccent}</em>
                  </h2>
                  <p className="pl-note">
                    All products can be made as per standard and custom sizes and prints to meet your brand&apos;s
                    needs.
                  </p>
                </div>

                <ul className="pl-grid">
                  {products.map((product) => {
                    const href = `${basePath}/${product.slug}`;
                    const card = (
                      <>
                        <div className="pl-card-img">
                          <Image
                            src={product.image}
                            alt={product.alt}
                            width={640}
                            height={480}
                            sizes="(min-width: 1200px) 22vw, (min-width: 992px) 30vw, (min-width: 640px) 46vw, 92vw"
                          />
                        </div>

                        <div className="pl-card-body">
                          <h3>{product.title}</h3>
                        </div>
                      </>
                    );

                    return (
                      <li key={product.slug}>
                        {/* only the demo product has a detail page for now */}
                        {href === DEMO_PRODUCT_HREF ? (
                          <Link className="pl-card" href={href}>
                            {card}
                          </Link>
                        ) : (
                          <div className="pl-card">{card}</div>
                        )}
                      </li>
                    );
                  })}
                </ul>

                {/* one pair of buttons for the whole range */}
                <div className="pl-actions">
                  <button className="button primary" type="button" onClick={openQuote}>
                    Request a Quote
                  </button>
                  {/* opens the catalogue PDF at this range's first product */}
                  <a
                    className="button pd-catalogue-btn"
                    href={`/assets/catalogue/Arvis%20catalogue.pdf${products[0] ? `#page=${products[0].page}` : ""}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View Catalogue <Eye size={16} strokeWidth={1.8} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </section>

        </main>
      )}
    </SiteShell>
  );
}
