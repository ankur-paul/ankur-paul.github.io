import { describe, expect, it } from "vitest";
import { capText, htmlToText, MAX_SOURCE_CHARS } from "@/scripts/html-to-text";

describe("htmlToText", () => {
  it("removes scripts, styles, comments and tags", () => {
    const html = `<html><head><title>Old Age Pension</title>
      <style>body { color: red }</style>
      <script type="text/javascript">var x = "<p>not text</p>";</script></head>
      <body><!-- menu --><noscript>Enable JS</noscript>
      <p>Pension of <b>Rs. 1500</b> per month.</p></body></html>`;
    const text = htmlToText(html);
    expect(text).toContain("Old Age Pension");
    expect(text).toContain("Pension of Rs. 1500 per month.");
    expect(text).not.toMatch(/color: red|var x|not text|menu|Enable JS|</);
  });

  it("collapses whitespace and keeps block elements on separate lines", () => {
    const html = "<ul>\n  <li>Age   60 or above</li>\n\n\n  <li>Income\tbelow\r\n Rs. 60,000</li>\n</ul>";
    expect(htmlToText(html)).toBe("Age 60 or above\nIncome below Rs. 60,000");
  });

  it("decodes entities", () => {
    expect(htmlToText("<p>Who&#039;s eligible &amp; why&nbsp;&#x20B9;500</p>")).toBe("Who's eligible & why ₹500");
  });
});

describe("capText", () => {
  it("leaves short text alone", () => {
    expect(capText("short")).toBe("short");
  });

  it("cuts long text to the cap and marks the cut", () => {
    const capped = capText("x".repeat(MAX_SOURCE_CHARS + 500));
    expect(capped.length).toBe(MAX_SOURCE_CHARS);
    expect(capped.endsWith("[... truncated]")).toBe(true);
    expect(capText("abcdefghijklmnopqrstuvwxyz", 20)).toHaveLength(20);
  });
});
