import { BadRequestException } from "@nestjs/common";
import { BLOCK_TYPES, parseBlocks } from "./blocks.schema";

const block = (type: string, data: Record<string, unknown>) => ({
  id: "b1",
  type,
  data,
});

describe("parseBlocks", () => {
  it("accepts every block type the website renders", () => {
    expect([...BLOCK_TYPES].sort()).toEqual(
      [
        "cards",
        "contact",
        "cta",
        "faq",
        "hero",
        "homePage",
        "image",
        "products",
        "richText",
        "section",
        "table",
        "testimonials",
        "video",
      ].sort(),
    );
  });

  it("keeps the hero's eyebrow, second button and figures", () => {
    const [hero] = parseBlocks([
      block("hero", {
        heading: "Hello",
        eyebrow: "Since 2011",
        secondaryLabel: "Contact",
        secondaryUrl: "/contact",
        stats: [{ value: "15+", label: "Years" }],
        align: "left",
      }),
    ]);
    expect(hero.data).toMatchObject({
      eyebrow: "Since 2011",
      secondaryUrl: "/contact",
      stats: [{ value: "15+", label: "Years" }],
    });
  });

  it("sanitises section HTML and applies defaults", () => {
    const [section] = parseBlocks([
      block("section", {
        title: "T",
        body: "<p>ok</p><script>alert(1)</script>",
      }),
    ]);
    const data = section.data as {
      body: string;
      tone: string;
      display: string;
      items: unknown[];
    };
    expect(data.body).toBe("<p>ok</p>");
    expect(data).toMatchObject({ tone: "light", display: "none", items: [] });
  });

  it("rejects javascript: links and unknown block types", () => {
    expect(() =>
      parseBlocks([
        block("cta", {
          heading: "x",
          buttonLabel: "Go",
          buttonUrl: "javascript:alert(1)",
        }),
      ]),
    ).toThrow(BadRequestException);
    expect(() => parseBlocks([block("script", {})])).toThrow(
      BadRequestException,
    );
  });

  it("only allows YouTube and Vimeo for video blocks", () => {
    expect(() =>
      parseBlocks([
        block("video", { url: "https://www.youtube.com/watch?v=abc123xyz" }),
      ]),
    ).not.toThrow();
    expect(() =>
      parseBlocks([block("video", { url: "https://evil.example.com/v.mp4" })]),
    ).toThrow(BadRequestException);
    expect(() =>
      parseBlocks([
        block("video", { url: "http://www.youtube.com/watch?v=abc123xyz" }),
      ]),
    ).toThrow(BadRequestException);
  });

  it("keeps table rows aligned with the columns it was given", () => {
    const [table] = parseBlocks([
      block("table", {
        columns: ["A", "B"],
        rows: [
          ["1", "2"],
          ["3", "4"],
        ],
      }),
    ]);
    expect(table.data).toMatchObject({
      columns: ["A", "B"],
      rows: [
        ["1", "2"],
        ["3", "4"],
      ],
    });
  });
});
