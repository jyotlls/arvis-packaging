/* Site-wide settings used by metadata and structured data. */

// Live domain. Set NEXT_PUBLIC_SITE_URL in the deployment if it differs.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.arvispackaging.com").replace(/\/$/, "");

export const SITE_NAME = "Arvis Packaging";

// Keep the site out of search engines until launch — switch to true when going live.
// Controls the robots meta tag in layout.tsx.
export const SITE_INDEXABLE = false;

// Only one product detail page is live, as a design demo. Every other product card stays unlinked.
export const DEMO_PRODUCT_SLUG = "handle-paper-bags";
export const DEMO_PRODUCT_HREF = `/products/paper/${DEMO_PRODUCT_SLUG}`;

export const CONTACT = {
  email: "sales@arvispackaging.com",
  phones: ["+91-81696-04127", "+1-203-527-0992"],
};

// Default social-share image (used when a page doesn't set its own).
export const DEFAULT_OG_IMAGE = {
  url: "/assets/banner/banner-1.webp",
  width: 1920,
  height: 880,
  alt: "Arvis Packaging paper, plastic, molded fiber and aluminum packaging",
};
