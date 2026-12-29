import type { Block } from "@/types/cms";

export const BLOCK_LABELS: Record<Block["type"], string> = {
  hero: "Hero banner",
  richText: "Text",
  image: "Image",
  cards: "Cards / features",
  cta: "Call to action",
  faq: "FAQ",
  section: "Content section",
  table: "Table",
  contact: "Contact form + details",
  products: "Products list",
  video: "Video (YouTube / Vimeo)",
  testimonials: "Testimonials",
  homePage: "Home page (all sections)",
};

export function newBlock(type: Block["type"]): Block {
  const id = crypto.randomUUID();
  switch (type) {
    case "section":
      return {
        id,
        type,
        data: {
          title: "Section title",
          tone: "light",
          imageSide: "right",
          display: "none",
          items: [],
        },
      };
    case "table":
      return {
        id,
        type,
        data: {
          title: "Table title",
          tone: "light",
          columns: ["Column 1", "Column 2"],
          rows: [["", ""]],
        },
      };
    case "contact":
      return {
        id,
        type,
        data: { title: "Contact us", showDetails: true, tone: "light" },
      };
    case "products":
      return {
        id,
        type,
        data: {
          title: "Our products",
          variant: "featured",
          limit: 6,
          tone: "light",
        },
      };
    case "video":
      return {
        id,
        type,
        data: { title: "Watch our story", url: "", tone: "light" },
      };
    case "homePage":
      return { id, type, data: {} };
    case "testimonials":
      return {
        id,
        type,
        data: { title: "What our clients say", limit: 6, tone: "light" },
      };
    case "hero":
      return { id, type, data: { heading: "New heading", align: "center" } };
    case "richText":
      return { id, type, data: { html: "<p></p>" } };
    case "image":
      return { id, type, data: { url: "", alt: "" } };
    case "cards":
      return { id, type, data: { items: [{ title: "First card" }] } };
    case "cta":
      return {
        id,
        type,
        data: {
          heading: "Ready to start?",
          buttonLabel: "Contact us",
          buttonUrl: "/contact",
        },
      };
    case "faq":
      return { id, type, data: { items: [{ question: "", answer: "" }] } };
  }
}
