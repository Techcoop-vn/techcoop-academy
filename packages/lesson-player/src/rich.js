import { esc } from './iso.js';

const TAGS = new Set(['p', 'br', 'strong', 'b', 'em', 'i', 'code', 'pre', 'ul', 'ol', 'li', 'table', 'caption', 'thead', 'tbody', 'tr', 'th', 'td', 'h3', 'h4', 'a', 'details', 'summary', 'span']);
const DROP = new Set(['script', 'style', 'svg', 'math', 'iframe', 'object', 'embed', 'img', 'video', 'audio', 'link', 'meta']);
const safeHref = (value) => {
  const href = String(value || '').trim();
  if (/^#[\w-]+$/.test(href)) return href;
  try { return new URL(href).protocol === 'https:' ? href : ''; } catch { return ''; }
};

/** Parse generated host HTML while inert; copy only text, allowed tags and safe link URLs. */
export function htmlToRich(html) {
  const template = document.createElement('template');
  template.innerHTML = String(html || '');
  const visit = (node) => {
    if (node.nodeType === 3) return [node.textContent];
    if (node.nodeType !== 1) return [];
    const tag = node.localName;
    if (DROP.has(tag)) return [];
    const children = [...node.childNodes].flatMap(visit);
    return TAGS.has(tag) ? [{ tag, children, ...(tag === 'a' ? { href: safeHref(node.getAttribute('href')) } : {}) }] : children;
  };
  return [...template.content.childNodes].flatMap(visit);
}

/** Structured content is checked again at the rendering boundary, never accepted as raw HTML. */
export function renderRich(nodes) {
  return nodes.map(node => {
    if (typeof node === 'string') return esc(node);
    const children = renderRich(node.children || []);
    if (!TAGS.has(node.tag)) return children;
    if (node.tag === 'br') return '<br>';
    const href = node.tag === 'a' && safeHref(node.href);
    const attrs = href ? ` href="${esc(href)}"${href.startsWith('https:') ? ' target="_blank" rel="noopener noreferrer"' : ''}` : '';
    return `<${node.tag}${attrs}>${children}</${node.tag}>`;
  }).join('');
}

export function richText(nodes) {
  return nodes.map(node => typeof node === 'string' ? node : richText(node.children || [])).join('');
}
