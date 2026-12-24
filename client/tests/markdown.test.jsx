import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import Markdown from '../src/components/Markdown';

const BASE = 'https://github.com/acme/rocket/issues/7';
const show = (text) => render(<Markdown baseUrl={BASE}>{text}</Markdown>).container;

describe('Markdown: what GitHub issues use', () => {
  it('renders headings below the page headings, so the outline stays correct', () => {
    show('# Steps\n\n## Expected\n\n###### Small');
    expect(screen.getByRole('heading', { name: 'Steps', level: 3 })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Expected', level: 4 })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Small', level: 6 })).toBeTruthy();
  });

  it('renders lists, task lists and inline code', () => {
    const page = show('- one\n- two\n\n1. first\n\n- [x] done\n- [ ] open\n\nRun `npm ci` now');
    expect(page.querySelectorAll('ul').length).toBeGreaterThan(0);
    expect(page.querySelectorAll('ol')).toHaveLength(1);
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes.map((box) => box.checked)).toEqual([true, false]);
    expect(boxes.every((box) => box.disabled)).toBe(true);
    expect(page.querySelector('p code').textContent).toBe('npm ci');
  });

  it('renders code blocks as text, in a region that can be scrolled with the keyboard', () => {
    show('```js\nconst a = "<b>not bold</b>";\n```');
    const code = screen.getByRole('region', { name: 'Code' });
    expect(code.textContent).toContain('const a = "<b>not bold</b>";');
    expect(code.tabIndex).toBe(0);
    expect(code.querySelector('b')).toBeNull();
  });

  it('renders tables in their own scroll area', () => {
    show('| OS | Works |\n|---|---|\n| Linux | yes |');
    const table = within(screen.getByRole('region', { name: 'Table' })).getByRole('table');
    expect(within(table).getByRole('columnheader', { name: 'OS' })).toBeTruthy();
    expect(within(table).getByRole('cell', { name: 'Linux' })).toBeTruthy();
  });

  it('keeps single line breaks, like GitHub does in issues', () => {
    expect(show('line one\nline two').querySelectorAll('br')).toHaveLength(1);
  });

  it('opens links in a new tab without handing over the window or our address', () => {
    show('[docs](https://example.com/docs) and https://example.org');
    const link = screen.getByRole('link', { name: 'docs' });
    expect(link.getAttribute('href')).toBe('https://example.com/docs');
    expect(link.target).toBe('_blank');
    expect(link.rel).toContain('noopener');
    expect(link.rel).toContain('noreferrer');
    expect(screen.getByRole('link', { name: 'https://example.org' })).toBeTruthy();
  });

  it('points relative links at GitHub, not at our own site', () => {
    show('[code](/acme/rocket/blob/main/a.js) [comment](#issuecomment-1)');
    expect(screen.getByRole('link', { name: 'code' }).getAttribute('href')).toBe('https://github.com/acme/rocket/blob/main/a.js');
    expect(screen.getByRole('link', { name: 'comment' }).getAttribute('href')).toBe(`${BASE}#issuecomment-1`);
  });
});

describe('Markdown: content we do not trust', () => {
  const FORBIDDEN = 'script, iframe, object, embed, form, style, svg, video, audio, link, meta, base, button, textarea';

  it.each([
    ['a script tag', '<script>window.hacked = true</script>'],
    ['a script inside a sentence', 'hello <script>window.hacked = true</script> there'],
    ['an event handler', '<img src=x onerror="window.hacked = true">'],
    ['an svg', '<svg onload="window.hacked = true"><circle /></svg>'],
    ['an iframe', '<iframe src="https://evil.example"></iframe>'],
    ['a form', '<form action="https://evil.example"><input name="password"></form>'],
    ['a style tag', '<style>body { display: none }</style>'],
    ['a tag that is never closed', '<div onclick="window.hacked = true" '],
    ['a script inside a table', '| a |\n|---|\n| <script>window.hacked = true</script> |'],
    ['a script hidden behind a comment', '<!-- x --><script>window.hacked = true</script>'],
    ['a handler on a link', '<a href="https://evil.example" onclick="window.hacked = true">click</a>'],
    ['a tag built from the parts of another', '<scr<script>ipt>window.hacked = true</script>'],
    ['an encoded tag', '&lt;img src=x onerror=window.hacked=true&gt;'],
  ])('never creates elements from %s', (_, text) => {
    const page = show(text);
    expect(page.querySelector(FORBIDDEN)).toBeNull();
    expect(page.querySelector('input:not([type="checkbox"])')).toBeNull();
    for (const element of page.querySelectorAll('*')) {
      expect(element.getAttributeNames().filter((name) => name.startsWith('on') || name === 'style')).toEqual([]);
    }
    expect(window.hacked).toBeUndefined();
  });

  it.each([
    '[x](javascript:alert(1))',
    '[x](JaVaScRiPt:alert(1))',
    '[x](  javascript:alert(1))',
    '[x](&#106;avascript:alert(1))',
    '[x](java&#x0A;script:alert(1))',
    '[x](vbscript:msgbox(1))',
    '[x](data:text/html;base64,PHNjcmlwdD4=)',
    '[x](file:///etc/passwd)',
    '[x][1]\n\n[1]: javascript:alert(1)',
    '<javascript:alert(1)>',
  ])('does not link to %s', (text) => {
    for (const link of show(text).querySelectorAll('a')) {
      expect(link.getAttribute('href') ?? '').toMatch(/^(https?:|mailto:|$)/);
    }
  });

  it('loads images from GitHub only, and offers other images as a link', () => {
    const page = show(
      [
        '![screenshot](https://github.com/user-attachments/assets/1)',
        '![tracker](https://evil.example/pixel.png?user=1)',
        '![fake](https://github.com.evil.example/a.png)',
        '![insecure](http://github.com/a.png)',
        '![inline](data:image/svg+xml;base64,PHN2Zz4=)',
        '![ref][pic]\n\n[pic]: https://evil.example/ref.png',
      ].join('\n\n'),
    );
    expect([...page.querySelectorAll('img')].map((img) => img.getAttribute('src'))).toEqual([
      'https://github.com/user-attachments/assets/1',
    ]);
    expect(screen.getByRole('link', { name: 'Image: tracker ↗' }).getAttribute('href')).toContain('evil.example');
  });

  it('shows images that people pasted as HTML, without any other attribute', () => {
    const page = show('<img width="900" alt="crash" src="https://github.com/user-attachments/assets/2" onload="window.hacked = true" />');
    const image = page.querySelector('img');
    expect(image.getAttribute('src')).toBe('https://github.com/user-attachments/assets/2');
    expect(image.alt).toBe('crash');
    expect(image.hasAttribute('onload')).toBe(false);
    expect(image.hasAttribute('width')).toBe(false);
  });

  it('drops template comments and keeps the text inside harmless tags', () => {
    const page = show('<!-- Please search first -->\n\n<details><summary>Logs</summary>\n\nline 1\n\n</details>');
    expect(page.textContent).not.toContain('Please search');
    expect(page.textContent).not.toContain('<');
    expect(page.textContent).toContain('Logs');
    expect(page.textContent).toContain('line 1');
  });
});

describe('Markdown: content that breaks the parser', () => {
  afterEach(() => vi.restoreAllMocks());

  it('falls back to plain text instead of taking the page down', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {}); // React reports the error it recovers from
    const text = `${'>'.repeat(20_000)} deep <b>quote</b>`;
    const page = show(text);
    expect(page.textContent).toContain('deep');
    expect(page.querySelector('b')).toBeNull();
  }, 20_000);
});
