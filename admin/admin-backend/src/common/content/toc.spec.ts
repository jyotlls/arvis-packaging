import { buildToc } from "./toc";

describe("buildToc", () => {
  it("nests h3 under h2, injects ids and de-duplicates", () => {
    const { html, toc } = buildToc(
      "<h2>Intro</h2><h3>Part A</h3><h3>Part B</h3><h2>Intro</h2><p>x</p>",
    );
    expect(toc).toEqual([
      {
        id: "intro",
        text: "Intro",
        level: 2,
        children: [
          { id: "part-a", text: "Part A", level: 3 },
          { id: "part-b", text: "Part B", level: 3 },
        ],
      },
      { id: "intro-2", text: "Intro", level: 2, children: [] },
    ]);
    expect(html).toContain('<h2 id="intro">Intro</h2>');
    expect(html).toContain('<h2 id="intro-2">Intro</h2>');
  });

  it("ignores headings inside tables and replaces existing ids", () => {
    const { html, toc } = buildToc(
      '<table><tr><td><h2>Cell</h2></td></tr></table><h2 id="old">A &amp; B</h2>',
    );
    expect(toc.map((t) => t.id)).toEqual(["a-b"]);
    expect(html).toContain("<h2>Cell</h2>");
    expect(html).toContain('<h2 id="a-b">A &amp; B</h2>');
  });
});
