import { useLocation } from 'react-router-dom';
import Seo from './Seo';

const PRIVATE_ROUTE = /^\/(?:login|register|dashboard|bookmarks|my-contributions|settings|pull-requests|projects(?:\/|$)|organizations|recommended|users(?:\/|$))/;

export default function RouteSeo() {
  const { pathname } = useLocation();
  const normalizedPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  if (normalizedPath === '/' || normalizedPath === '/guides/first-open-source-contribution') return null;

  const title = PRIVATE_ROUTE.test(normalizedPath)
    ? 'Your OpenSourceCompanion workspace'
    : normalizedPath === '/issues'
      ? 'Browse Beginner-Friendly Open-Source Issues | OpenSourceCompanion'
      : /^\/issues\/[^/]+\/[^/]+\/[^/]+$/.test(normalizedPath)
        ? 'GitHub Issue Details | OpenSourceCompanion'
        : 'Page Not Found | OpenSourceCompanion';
  const description = PRIVATE_ROUTE.test(normalizedPath)
    ? 'Sign in to manage your open-source contribution workspace.'
    : 'Explore public GitHub issues and find an open-source contribution that fits your skills.';

  return <Seo title={title} description={description} robots="noindex,follow" />;
}
