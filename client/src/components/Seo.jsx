import { useEffect } from 'react';
import { PRODUCT_NAME } from '../config/brand';

export const SITE_ORIGIN = 'https://opensourcecompanion-fam4.onrender.com';

function upsertMeta(attribute, key, content) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.append(element);
  }
  element.content = content;
}

function clean(value, fallback) {
  const result = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
  return result || fallback;
}

export default function Seo({ title, description, path, type = 'website', robots = 'index,follow,max-image-preview:large', image = `${SITE_ORIGIN}/social-preview.png`, jsonLd }) {
  useEffect(() => {
    const safeTitle = clean(title, PRODUCT_NAME);
    const safeDescription = clean(description, `Discover open-source issues and track contributions with ${PRODUCT_NAME}.`);
    const safePath = typeof path === 'string' && /^\/(?!\/)[a-zA-Z0-9/_-]*$/.test(path) ? path : null;
    const canonical = safePath ? new URL(safePath, SITE_ORIGIN).href : null;
    document.title = safeTitle;
    upsertMeta('name', 'description', safeDescription);
    upsertMeta('name', 'robots', robots);
    upsertMeta('property', 'og:site_name', PRODUCT_NAME);
    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:title', safeTitle);
    upsertMeta('property', 'og:description', safeDescription);
    upsertMeta('property', 'og:image', image);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', safeTitle);
    upsertMeta('name', 'twitter:description', safeDescription);
    upsertMeta('name', 'twitter:image', image);

    let canonicalLink = document.head.querySelector('link[rel="canonical"]');
    if (canonical) {
      if (!canonicalLink) {
        canonicalLink = document.createElement('link');
        canonicalLink.rel = 'canonical';
        document.head.append(canonicalLink);
      }
      canonicalLink.href = canonical;
    } else {
      canonicalLink?.remove();
    }
    const ogUrl = canonical ?? SITE_ORIGIN + window.location.pathname;
    upsertMeta('property', 'og:url', ogUrl);

    const schemaId = 'page-jsonld';
    document.getElementById('initial-home-jsonld')?.remove();
    document.getElementById('initial-guide-jsonld')?.remove();
    document.getElementById(schemaId)?.remove();
    if (jsonLd) {
      const script = document.createElement('script');
      script.id = schemaId;
      script.type = 'application/ld+json';
      // JSON.stringify escapes dynamic strings as JSON; escape HTML close tags as an extra guard.
      script.textContent = JSON.stringify(jsonLd).replace(/</g, '\\u003c');
      document.head.append(script);
    }
  }, [title, description, path, type, robots, image, jsonLd]);

  return null;
}
