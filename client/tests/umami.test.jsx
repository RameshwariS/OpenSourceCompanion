import { afterEach, expect, test } from 'vitest';
import { cleanVisit, startUmami } from '../src/utils/umami';

const scripts = () => document.head.querySelectorAll('script[data-website-id]');
const { origin } = window.location;

afterEach(() => scripts().forEach((script) => script.remove()));

test('nothing is loaded without a website ID', () => {
  startUmami('');
  expect(scripts()).toHaveLength(0);
});

test('the script gets the website ID and the function that cleans addresses', () => {
  startUmami('site-1');
  const [script] = scripts();
  expect(script.dataset.websiteId).toBe('site-1');
  expect(window[script.getAttribute('data-before-send')]).toBe(cleanVisit);
});

test('searches and usernames are removed, and campaign tags are kept', () => {
  const visit = cleanVisit('event', { title: 'Issues', url: `${origin}/issues?q=secret&utm_source=linkedin#top`, referrer: '/users/sample?tab=1' });
  expect(visit).toEqual({ title: 'Issues', url: `${origin}/issues?utm_source=linkedin`, referrer: `${origin}/users/profile` });
  expect(cleanVisit('event', { url: `${origin}/`, referrer: '' }).referrer).toBe('');
});
