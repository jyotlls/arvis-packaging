import { cleanHtml } from "./zod";

describe("cleanHtml", () => {
  it("keeps image width/height styles and alignment classes only", () => {
    const out = cleanHtml(
      '<img src="/a.png" class="img-left evil" style="width:50%;height:10px;position:fixed">',
    );
    expect(out).toContain("width:50%");
    expect(out).toContain("height:10px");
    expect(out).not.toContain("position");
    expect(out).toContain('class="img-left"');
    expect(out).not.toContain("evil");
  });

  it("keeps plain class names and drops unsafe ones", () => {
    const out = cleanHtml('<p class="lead x&quot;y 9bad">Hi</p>');
    expect(out).toBe('<p class="lead">Hi</p>');
  });

  it("allows tfoot, caption and span", () => {
    const out = cleanHtml(
      "<table><caption>c</caption><tfoot><tr><td><span>x</span></td></tr></tfoot></table>",
    );
    expect(out).toContain("<caption>");
    expect(out).toContain("<tfoot>");
    expect(out).toContain("<span>");
  });

  it("restricts link target and keeps nofollow", () => {
    const out = cleanHtml(
      '<a href="https://x.com" target="_top" title="t" id="a1" rel="nofollow">l</a>',
    );
    expect(out).not.toContain("_top");
    expect(out).toContain('title="t"');
    expect(out).toContain('id="a1"');
    expect(out).toContain('rel="noopener noreferrer nofollow"');
    expect(cleanHtml('<a href="https://x.com" target="_blank">l</a>')).toContain(
      'target="_blank"',
    );
  });

  it("strips scripts and javascript links", () => {
    const out = cleanHtml('<script>x()</script><a href="javascript:x()">l</a>');
    expect(out).not.toContain("script");
    expect(out).not.toContain("javascript");
  });
});
