import sanitizeHtml from "sanitize-html";

/**
 * Tags that the TinyMCE editor in the admin panel can produce.
 * Anything not listed here is removed (allowlist approach).
 */
const ALLOWED_TAGS = [
  "p",
  "br",
  "hr",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "sub",
  "sup",
  "span",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "ul",
  "ol",
  "li",
  "blockquote",
  "pre",
  "code",
  "a",
  "table",
  "caption",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "th",
  "td",
];

/** Text alignment values the editor can emit. */
const TEXT_ALIGN_VALUES = [/^(left|right|center|justify)$/];

/** Strict size values (for example 100% or 480px) for table dimensions. */
const SIZE_VALUES = [/^\d{1,4}(\.\d+)?(px|%)$/];

/** Style rules shared by every element that supports alignment. */
const ALIGNABLE_STYLES = { "text-align": TEXT_ALIGN_VALUES };

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ALLOWED_TAGS,
  allowedAttributes: {
    a: ["href", "title", "target", "rel"],
    p: ["style"],
    h1: ["style"],
    h2: ["style"],
    h3: ["style"],
    h4: ["style"],
    h5: ["style"],
    h6: ["style"],
    li: ["style"],
    table: ["style"],
    th: ["style", "colspan", "rowspan"],
    td: ["style", "colspan", "rowspan"],
  },
  allowedStyles: {
    p: ALIGNABLE_STYLES,
    h1: ALIGNABLE_STYLES,
    h2: ALIGNABLE_STYLES,
    h3: ALIGNABLE_STYLES,
    h4: ALIGNABLE_STYLES,
    h5: ALIGNABLE_STYLES,
    h6: ALIGNABLE_STYLES,
    li: ALIGNABLE_STYLES,
    th: ALIGNABLE_STYLES,
    td: ALIGNABLE_STYLES,
    table: {
      width: SIZE_VALUES,
      height: SIZE_VALUES,
      "border-collapse": [/^(collapse|separate)$/],
    },
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesAppliedToAttributes: ["href"],
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => {
      const nextAttribs: Record<string, string> = {
        ...attribs,
        rel: "noopener noreferrer nofollow",
      };

      if (nextAttribs.target && nextAttribs.target !== "_blank") {
        delete nextAttribs.target;
      }

      return { tagName, attribs: nextAttribs };
    },
  },
};

/**
 * Sanitizes the HTML produced by the TinyMCE editor before it is rendered.
 *
 * Only the tags, attributes, styles and URL schemes in the allowlist survive.
 * Scripts, iframes, images, event handlers and `javascript:` links are removed.
 * The result is safe to pass to `dangerouslySetInnerHTML`.
 *
 * @param html - Raw HTML stored in a text block.
 * @returns Sanitized HTML, or an empty string when there is no content.
 */
export function sanitizePostHtml(html: string | null | undefined): string {
  if (!html) {
    return "";
  }

  return sanitizeHtml(html, SANITIZE_OPTIONS);
}
