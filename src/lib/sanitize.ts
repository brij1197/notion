import sanitizeHtml from "sanitize-html";

// Largest editor document (as HTML) the server will store.
export const MAX_EDITOR_STATE_BYTES = 200_000;

// Only the markup TipTap's StarterKit can produce. Everything else
// (scripts, event handlers, links, images, styles) is stripped.
const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "strong",
    "b",
    "em",
    "i",
    "s",
    "code",
    "pre",
    "blockquote",
    "ul",
    "ol",
    "li",
    "br",
    "hr",
  ],
  allowedAttributes: {
    ol: ["start"],
  },
  allowedSchemes: [],
  disallowedTagsMode: "discard",
};

export function sanitizeEditorHtml(html: string): string {
  return sanitizeHtml(html, OPTIONS);
}
