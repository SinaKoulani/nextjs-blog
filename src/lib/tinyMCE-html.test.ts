import { describe, expect, it } from "vitest";
import { sanitizePostHtml } from "./tinyMCE-html";

describe("sanitizePostHtml", () => {
  it("removes script tags", () => {
    const result = sanitizePostHtml(
      '<p>Hello</p><script>alert("XSS")</script>',
    );

    expect(result).not.toContain("<script>");
    expect(result).toContain("Hello");
  });

  it("removes event handlers", () => {
    const result = sanitizePostHtml(
      '<img src="x" onerror="alert(1)"><p onclick="alert(1)">Hello</p>',
    );

    expect(result).not.toContain("onerror");
    expect(result).not.toContain("onclick");
  });

  it("removes javascript URLs", () => {
    const result = sanitizePostHtml('<a href="javascript:alert(1)">Click</a>');

    expect(result).not.toContain("javascript:");
  });

  it("removes iframe tags", () => {
    const result = sanitizePostHtml(
      '<iframe src="https://example.com"></iframe><p>Hello</p>',
    );

    expect(result).not.toContain("<iframe");
    expect(result).toContain("Hello");
  });

  it("returns an empty string for empty input", () => {
    expect(sanitizePostHtml("")).toBe("");
    expect(sanitizePostHtml(null)).toBe("");
  });
});
