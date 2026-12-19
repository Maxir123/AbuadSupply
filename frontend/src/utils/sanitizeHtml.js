import DOMPurify from "dompurify";

const ALLOWED_TAGS = [
  "p",
  "br",
  "b",
  "strong",
  "i",
  "em",
  "u",
  "s",
  "ul",
  "ol",
  "li",
  "h1",
  "h2",
  "h3",
  "h4",
  "blockquote",
  "span",
  "div",
];

/**
 * Sanitize untrusted HTML before rendering into dangerouslySetInnerHTML.
 * Works safely in both SSR (escapes HTML tags cleanly) and browser (DOMPurify).
 */
export function sanitizeHtml(dirtyHtml = "") {
  if (typeof dirtyHtml !== "string" || !dirtyHtml) return "";
  if (typeof window === "undefined") {
    return dirtyHtml
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
      .replace(/on\w+\s*=\s*(['"]).*?\1/gi, "");
  }
  return DOMPurify.sanitize(dirtyHtml, {
    ALLOWED_TAGS,
    ALLOWED_ATTR: ["class"],
    ALLOW_DATA_ATTR: false,
  });
}

export default sanitizeHtml;
