// Visitor statistics with Umami (no cookies). Off unless the build has VITE_UMAMI_WEBSITE_ID.
const SCRIPT = 'https://cloud.umami.is/script.js';

// Searches and usernames stay out of the statistics. Only utm_* parameters, which say where a visitor came from, are kept.
function cleanUrl(value) {
  if (!value) return value;
  const url = new URL(value, window.location.origin);
  for (const key of [...url.searchParams.keys()]) if (!key.startsWith('utm_')) url.searchParams.delete(key);
  url.hash = '';
  if (url.origin === window.location.origin) url.pathname = url.pathname.replace(/^\/users\/[^/]+/, '/users/profile');
  return url.href;
}

export function cleanVisit(type, payload) {
  try {
    return { ...payload, url: cleanUrl(payload.url), referrer: cleanUrl(payload.referrer) };
  } catch {
    return false; // an address that can't be cleaned is not sent
  }
}

export function startUmami(websiteId = import.meta.env.VITE_UMAMI_WEBSITE_ID) {
  if (!websiteId) return;
  window.cleanUmamiVisit = cleanVisit; // the script looks this up by name
  const script = document.createElement('script');
  script.src = SCRIPT;
  script.defer = true;
  script.dataset.websiteId = websiteId;
  script.dataset.beforeSend = 'cleanUmamiVisit';
  document.head.append(script);
}
