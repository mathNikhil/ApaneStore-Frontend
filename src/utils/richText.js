// Minimal rich-text support for tenant-entered descriptions (product/service/rental —
// all store types, not just service).
//
// Tenants type plain text in the description box. The toolbar above it wraps the
// selected text in a small set of safe tags (bold, italic, underline, header).
// What gets stored is real HTML, but ONLY from that safe set — never whatever a
// tenant pastes — because this HTML is later rendered straight into the public
// storefront with dangerouslySetInnerHTML. No sanitization = any tenant could put
// a <script> or an onerror= handler in their own description and run it in every
// customer's browser who views that product. sanitizeRichText() is the guard: it
// rebuilds the markup from scratch, keeping only tags/structure on the allow list
// and dropping every attribute, so there is nothing left for a tenant to smuggle in.

const ALLOWED_TAGS = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'H1', 'H2', 'H3', 'H4', 'P', 'BR', 'UL', 'OL', 'LI']);
// Dropped whole, contents included — their inner text is never meant to be read
// as page copy (script/style source, or markup for an embedded document).
const STRIP_WITH_CONTENTS = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'NOSCRIPT']);
// This app's Tailwind base styles reset h1-h4 to look like plain text (no default
// size/weight), so a bare <h3> renders invisibly — same size as the paragraph
// around it. We stamp a fixed, hardcoded inline style onto heading tags we emit
// so a heading always looks like one, regardless of the host page's CSS. This is
// safe because the string is constant here, never derived from tenant input.
const HEADING_STYLE = 'display:block;font-weight:700;font-size:1.15em;margin:0.6em 0 0.3em;';

// Turns a tenant-entered description (plain text, or HTML containing only the tags
// the toolbar below can produce) into HTML that is safe to render with
// dangerouslySetInnerHTML. Call this at every place a description is displayed —
// never render product.description directly once it may contain markup.
export function sanitizeRichText(input) {
  if (!input) return '';
  const doc = new DOMParser().parseFromString(`<div>${input}</div>`, 'text/html');
  const clean = (node) => {
    const out = [];
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        const span = document.createElement('span');
        span.textContent = child.textContent;
        out.push(span.innerHTML); // text-escaped
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const tag = child.tagName;
        if (STRIP_WITH_CONTENTS.has(tag)) continue;
        const innerHtml = clean(child);
        if (ALLOWED_TAGS.has(tag)) {
          if (tag === 'BR') {
            out.push('<br>');
          } else if (tag === 'H1' || tag === 'H2' || tag === 'H3' || tag === 'H4') {
            out.push(`<${tag.toLowerCase()} style="${HEADING_STYLE}">${innerHtml}</${tag.toLowerCase()}>`);
          } else {
            out.push(`<${tag.toLowerCase()}>${innerHtml}</${tag.toLowerCase()}>`);
          }
        } else {
          // Unknown/disallowed tag (e.g. <script>, <img>, <a>) — keep its text, drop the tag.
          out.push(innerHtml);
        }
      }
    }
    return out.join('');
  };
  return clean(doc.body.firstChild);
}

// Wraps the current selection inside a <textarea> with the given tag, so the
// toolbar buttons (Bold/Italic/Underline/Header) work on whatever text the
// tenant has highlighted — same interaction as every basic rich-text box.
// Returns the new full text value and the new cursor position.
export function wrapSelection(textareaEl, openTag, closeTag) {
  const { selectionStart, selectionEnd, value } = textareaEl;
  const before = value.slice(0, selectionStart);
  const selected = value.slice(selectionStart, selectionEnd);
  const after = value.slice(selectionEnd);
  const newValue = `${before}${openTag}${selected}${closeTag}${after}`;
  const newCursor = selectionStart + openTag.length + selected.length + closeTag.length;
  return { newValue, newCursor };
}
