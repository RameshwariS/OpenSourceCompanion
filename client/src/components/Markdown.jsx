import { Component, memo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import remarkSafeContent, { isGithubImage, safeUrl } from '../utils/remarkSafeContent';

const scrollable = { tabIndex: 0, role: 'region' }; // lets keyboard users scroll it sideways

// Only the props listed here are passed on. The page already has an h1 and h2s, so headings
// inside the content start at h3 and the page outline stays correct.
const COMPONENTS = {
  h1: ({ children }) => <h3>{children}</h3>,
  h2: ({ children }) => <h4>{children}</h4>,
  h3: ({ children }) => <h5>{children}</h5>,
  h4: ({ children }) => <h6>{children}</h6>,
  h5: ({ children }) => <h6>{children}</h6>,
  h6: ({ children }) => <h6>{children}</h6>,
  a: ({ href, children }) =>
    href ? (
      <a href={href} target="_blank" rel="noopener noreferrer nofollow ugc">
        {children}
      </a>
    ) : (
      <span>{children}</span>
    ),
  img: ({ src, alt }) =>
    isGithubImage(src) ? (
      <img src={src} alt={alt ?? ''} loading="lazy" referrerPolicy="no-referrer" />
    ) : (
      <span>{alt || 'image'}</span>
    ),
  pre: ({ children }) => (
    <pre {...scrollable} aria-label="Code">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div {...scrollable} aria-label="Table" className="overflow-x-auto">
      <table>{children}</table>
    </div>
  ),
};

/** Content we can't parse must not take the whole page down: show it as plain text instead. */
class PlainTextFallback extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <div className="whitespace-pre-wrap">{this.props.text}</div>;
  }
}

/**
 * Renders Markdown written by people we don't know: GitHub issues, comments and AI answers.
 * No HTML is ever inserted. react-markdown builds React elements, remarkSafeContent removes raw HTML,
 * and safeUrl lets only http(s) and mailto addresses through.
 *
 * `baseUrl`: where relative links point to. For an issue that is its page on GitHub, not our own site.
 */
function Markdown({ children, baseUrl = 'https://github.com' }) {
  return (
    <div className="markdown">
      <PlainTextFallback key={children} text={children}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm, [remarkSafeContent, { baseUrl }], remarkBreaks]}
          urlTransform={(url) => safeUrl(url, baseUrl)}
          components={COMPONENTS}
          skipHtml
        >
          {children}
        </ReactMarkdown>
      </PlainTextFallback>
    </div>
  );
}

export default memo(Markdown);
