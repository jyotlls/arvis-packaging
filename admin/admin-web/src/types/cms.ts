export type PublishStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export interface HeroStat {
  value: string;
  label: string;
}
export interface HeroData {
  eyebrow?: string;
  heading: string;
  subheading?: string;
  imageUrl?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  secondaryLabel?: string;
  secondaryUrl?: string;
  stats?: HeroStat[];
  align: "left" | "center";
}

export type Tone = "light" | "muted" | "dark";
export type SectionDisplay =
  | "none"
  | "cards"
  | "bullets"
  | "checklist"
  | "steps"
  | "numbered"
  | "list"
  | "stats"
  | "people"
  | "links"
  | "tiles"
  | "grid";
export interface SectionItem {
  title: string;
  text?: string;
  tag?: string;
  meta?: string;
  imageUrl?: string;
  linkUrl?: string;
}
export interface SectionData {
  eyebrow?: string;
  title?: string;
  tone: Tone;
  body?: string;
  imageUrl?: string;
  imageAlt?: string;
  imageSide: "left" | "right";
  layout?: "stacked" | "split";
  display: SectionDisplay;
  items: SectionItem[];
  footer?: string;
  ctaLabel?: string;
  ctaUrl?: string;
}
export interface TableData {
  eyebrow?: string;
  title?: string;
  tone: Tone;
  columns: string[];
  rows: string[][];
}
export interface ContactData {
  eyebrow?: string;
  title?: string;
  text?: string;
  formTitle?: string;
  showDetails: boolean;
  tone: Tone;
}
export interface VideoData {
  eyebrow?: string;
  title?: string;
  url: string;
  tone: Tone;
}
export interface TestimonialsData {
  eyebrow?: string;
  title?: string;
  limit: number;
  tone: Tone;
}
export interface ProductsData {
  eyebrow?: string;
  title?: string;
  text?: string;
  variant: "catalogue" | "featured";
  limit: number;
  tone: Tone;
  linkLabel?: string;
  linkUrl?: string;
}
export interface RichTextData {
  html: string;
}
export interface ImageData {
  url: string;
  alt: string;
  caption?: string;
}
export interface CardItem {
  title: string;
  text?: string;
  imageUrl?: string;
  linkUrl?: string;
}
export interface CardsData {
  title?: string;
  items: CardItem[];
}
export interface CtaData {
  eyebrow?: string;
  heading: string;
  text?: string;
  buttonLabel: string;
  buttonUrl: string;
}
export interface FaqItem {
  question: string;
  answer: string;
}
export interface FaqData {
  title?: string;
  items: FaqItem[];
}

/** Mirrors the backend's blocks.schema.ts. */
export type Block =
  | { id: string; type: "hero"; data: HeroData }
  | { id: string; type: "richText"; data: RichTextData }
  | { id: string; type: "image"; data: ImageData }
  | { id: string; type: "cards"; data: CardsData }
  | { id: string; type: "cta"; data: CtaData }
  | { id: string; type: "faq"; data: FaqData }
  | { id: string; type: "section"; data: SectionData }
  | { id: string; type: "table"; data: TableData }
  | { id: string; type: "contact"; data: ContactData }
  | { id: string; type: "products"; data: ProductsData }
  | { id: string; type: "video"; data: VideoData }
  | { id: string; type: "testimonials"; data: TestimonialsData }
  | { id: string; type: "homePage"; data: HomePageData };

/** The home page's content: every section is optional; an empty one shows the built-in content. */
export interface HomePageData {
  hero?: {
    eyebrow?: string;
    headingLine1?: string;
    headingHighlight?: string;
    text?: string;
    imageUrl?: string;
    imageAlt?: string;
    primaryLabel?: string;
    primaryUrl?: string;
    secondaryLabel?: string;
    secondaryUrl?: string;
    stats?: { value: string; label: string }[];
  };
  intro?: {
    eyebrow?: string;
    title?: string;
    titleMuted?: string;
    imageUrl?: string;
    imageAlt?: string;
    badgeValue?: string;
    badgeLabel?: string;
    paragraphs?: string[];
    linkLabel?: string;
    linkUrl?: string;
  };
  capabilities?: {
    eyebrow?: string;
    title?: string;
    items?: { title: string; body?: string }[];
  };
  inAction?: {
    eyebrow?: string;
    title?: string;
    items?: { imageUrl?: string; title: string; body?: string }[];
  };
  products?: {
    eyebrow?: string;
    title?: string;
    text?: string;
    items?: { product: string; cas?: string; use?: string }[];
    linkLabel?: string;
    linkUrl?: string;
  };
  highlights?: { eyebrow?: string; title?: string; items?: string[] };
  leadership?: {
    eyebrow?: string;
    title?: string;
    people?: { name: string; role?: string; initials?: string }[];
    linkLabel?: string;
    linkUrl?: string;
  };
  esg?: {
    eyebrow?: string;
    title?: string;
    text?: string;
    linkLabel?: string;
    linkUrl?: string;
    pillars?: string[];
  };
  faq?: {
    eyebrow?: string;
    title?: string;
    items?: { question: string; answer: string }[];
  };
  consultation?: { eyebrow?: string; title?: string; text?: string };
  cta?: {
    eyebrow?: string;
    title?: string;
    buttonLabel?: string;
    buttonUrl?: string;
  };
}

export type BlockType = Block["type"];

export interface PageListItem {
  id: string;
  slug: string;
  title: string;
  status: PublishStatus;
  isHome: boolean;
  publishedAt: string | null;
  updatedAt: string;
}

export interface Page extends PageListItem {
  blocks: Block[];
  seoTitle: string | null;
  seoDesc: string | null;
  ogImage: string | null;
}

export interface PageOption {
  id: string;
  title: string;
  slug: string;
  status: PublishStatus;
  isHome: boolean;
}

export type MenuLocation = "HEADER" | "FOOTER";
export type MenuItemType = "PAGE" | "URL" | "GROUP";

export interface MenuItemDto {
  id: string;
  label: string;
  type: MenuItemType;
  pageId: string | null;
  url: string | null;
  openInNewTab: boolean;
  isVisible: boolean;
  page: PageOption | null;
  children: MenuItemDto[];
}

export interface MenuDto {
  id: string;
  location: MenuLocation;
  name: string;
  updatedAt: string;
  items: MenuItemDto[];
}
