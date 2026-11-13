"use client";

import Image from "next/image";
import Link from "next/link";
import { Eye } from "lucide-react";
import type { CatalogueProduct } from "../../data/paperProducts";
import type { RelatedProduct } from "../../data/relatedProducts";
import PageBanner from "../PageBanner";
import SiteShell from "../SiteShell";

type ProductDetailPageProps = {
  product: CatalogueProduct;
  banner: string;
  /* the range this product belongs to, for the breadcrumb */
  range: { label: string; href: string };
  related: RelatedProduct[];
};

/* One product: photo and summary, then its size tables as printed in the catalogue. */
export default function ProductDetailPage({ product, banner, range, related }: ProductDetailPageProps) {
  return (
    <SiteShell>
      {({ openQuote }) => (
        <main>
          {/* PAGE BANNER */}
          <PageBanner
            title={product.title}
            image={banner}
            trail={[range, { label: product.title }]}
            variant="article"
          />

          {/* PRODUCT */}
          <section className="pd-intro" aria-label="Product overview">
            <div className="pd-img">
              <Image
                src={product.image}
                alt={product.alt}
                width={640}
                height={480}
                sizes="(min-width: 992px) 44vw, 92vw"
                priority
              />
            </div>

            <div className="pd-copy">
              <h2 className="pd-name">{product.title}</h2>

              {product.options && (
                <dl className="pd-options">
                  {product.options.map((option) => (
                    <div key={option.label}>
                      <dt>{option.label}</dt>
                      <dd>{option.value}</dd>
                    </div>
                  ))}
                </dl>
              )}

              {product.note && <p className="pd-note">{product.note}</p>}

              <div className="pd-actions">
                <button className="button primary" type="button" onClick={openQuote}>
                  Request a Quote
                </button>
                {/* opens the catalogue PDF at this product's first page */}
                <a
                  className="button pd-catalogue-btn"
                  href={`/assets/arvis-catalogue.pdf#page=${product.page}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View Product Catalogue <Eye size={18} strokeWidth={1.8} aria-hidden="true" />
                </a>
              </div>
            </div>
          </section>

          {/* SPECIFICATIONS */}
          {product.tables.length > 0 && (
            <section className="pd-specs" aria-labelledby="pd-specs-title">
              <p className="eyebrow">
                <span className="brand-lines"></span>
                PRODUCT SPECIFICATIONS
              </p>
              <h2 id="pd-specs-title">
                Available Sizes &amp;
                <em> Packaging Details</em>
              </h2>

              {product.tables.map((table) => (
                <div className="pd-table-block" key={table.title}>
                  {/* the title only tells tables apart; a single table sits under the product name */}
                  {product.tables.length > 1 && <h3>{table.title}</h3>}
                  <div className="pd-table-scroll">
                    <table className="pd-table">
                      <thead>
                        <tr>
                          {table.columns.map((column) => (
                            <th key={column} scope="col">
                              {column}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {table.rows.map((row) => (
                          <tr key={row[0]}>
                            {row.map((cell, i) => (
                              <td key={table.columns[i]}>{cell}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* RELATED PRODUCTS */}
          {related.length > 0 && (
            <section className="pd-related" aria-labelledby="pd-related-title">
              <div className="pd-related-head">
                <h2 id="pd-related-title">
                  Related
                  <em> Products</em>
                </h2>
              </div>

              <ul className="pl-grid">
                {related.map((item) => (
                  <li key={item.href}>
                    {/* placeholder link for now; switch back to item.href when the product pages go live */}
                    <div className="pl-card">
                      <Link className="pl-card-main" href="#">
                        <div className="pl-card-img">
                          <Image
                            src={item.image}
                            alt={item.alt}
                            width={640}
                            height={480}
                            sizes="(min-width: 1200px) 21vw, (min-width: 640px) 44vw, 92vw"
                          />
                        </div>

                        <div className="pl-card-body">
                          <h3>{item.title}</h3>
                        </div>
                      </Link>

                      <div className="pl-card-actions">
                        <button className="button primary" type="button" onClick={openQuote}>
                          Request a Quote
                        </button>
                        <a
                          className="button pd-catalogue-btn"
                          href={`/assets/arvis-catalogue.pdf#page=${item.page}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          View Catalogue <Eye size={16} strokeWidth={1.8} aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </main>
      )}
    </SiteShell>
  );
}
