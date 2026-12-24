// A remark plugin for content written by strangers (GitHub issues, comments, AI answers).
//
// 1. Raw HTML never reaches the page. react-markdown would print it as text, which is safe but leaves
//    template comments and stray <details> tags all over the issue. We keep the text and drop the tags.
// 2. Images load only from GitHub. Any other host becomes a plain link, so opening an issue can't be
//    used to track the reader, and an AI answer can't smuggle data out inside an image address.

const INLINE_PARENTS = new Set(['paragraph', 'heading', 'emphasis', 'strong', 'delete', 'link', 'linkReference', 'tableCell']);
const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };

/** An absolute http(s) or mailto address, or '' when it is anything else (javascript:, data:, garbage). */
export function safeUrl(url, baseUrl) {
  try {
    const parsed = new URL(url, baseUrl);
    return SAFE_PROTOCOLS.has(parsed.protocol) ? parsed.href : '';
  } catch {
    return '';
  }
}

export function isGithubImage(url) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === 'https:' && (hostname === 'github.com' || hostname.endsWith('.githubusercontent.com'));
  } catch {
    return false;
  }
}

const decode = (text) => text.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, name) => ENTITIES[name]);
const attribute = (tag, name) => decode(new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(tag)?.[1] ?? '');

function htmlToNodes(html) {
  const visible = html.replace(/<!--[\s\S]*?(?:-->|$)/g, '');
  const nodes = [];
  for (const part of visible.split(/(<\/?[a-z][^<>]*>)/i)) {
    if (/^<img\b/i.test(part)) {
      const url = attribute(part, 'src');
      if (url) nodes.push({ type: 'image', url, alt: attribute(part, 'alt') });
    } else if (/^<br\b/i.test(part)) {
      nodes.push({ type: 'break' });
    } else if (/^<\/(td|th)\b/i.test(part)) {
      nodes.push({ type: 'text', value: ' ' });
    } else if (/^<\/(p|div|li|tr|summary|h[1-6])\b/i.test(part)) {
      nodes.push({ type: 'text', value: '\n' });
    } else if (part && !/^<\/?[a-z][^<>]*>$/i.test(part)) {
      nodes.push({ type: 'text', value: decode(part) });
    }
  }
  return nodes;
}

function cleanImage(image, baseUrl, insideLink) {
  const url = safeUrl(image.url, baseUrl);
  if (isGithubImage(url)) return { ...image, url };
  const label = { type: 'text', value: image.alt || 'image' };
  if (insideLink || !url) return label;
  return { type: 'link', url, children: [{ type: 'text', value: `Image: ${label.value} ↗` }] };
}

function walk(node, baseUrl, insideLink) {
  if (!node.children) return;
  const isInline = INLINE_PARENTS.has(node.type);
  const inLink = insideLink || node.type === 'link' || node.type === 'linkReference';

  node.children = node.children.flatMap((child) => {
    if (child.type === 'image') return cleanImage(child, baseUrl, inLink);
    if (child.type !== 'html') {
      walk(child, baseUrl, inLink);
      return child;
    }
    const nodes = htmlToNodes(child.value).map((n) => (n.type === 'image' ? cleanImage(n, baseUrl, inLink) : n));
    if (isInline) return nodes;
    // Between blocks, text needs a paragraph around it. Tags that held no text leave nothing behind.
    const hasContent = nodes.some((n) => (n.type === 'text' ? n.value.trim() : n.type !== 'break'));
    return hasContent ? { type: 'paragraph', children: nodes } : [];
  });
}

export default function remarkSafeContent({ baseUrl } = {}) {
  return (tree) => walk(tree, baseUrl, false);
}
