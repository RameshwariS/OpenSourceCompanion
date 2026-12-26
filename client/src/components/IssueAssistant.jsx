import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAIConversation, useAIStatus, useAskAI, useSummarizeIssue } from '../hooks/useAI';
import { describeAIError } from '../utils/aiErrors';
import AIRequirements, { ConnectGithubLink } from './AIRequirements';
import Markdown from './Markdown';
import { Skeleton } from './Skeleton';

function AIError({ error }) {
  const { message, fix } = describeAIError(error);
  return (
    <p role="alert" className="notice notice-warning mt-3">
      {message}{' '}
      {fix === 'key' && <Link to="/settings#ai" className="font-medium underline">Open AI settings</Link>}
      {fix === 'github' && <ConnectGithubLink className="font-medium underline" />}
    </p>
  );
}

/**
 * AI summary and chat for one issue. Render it with a `key` per issue, so a summary or a
 * half-written question never carries over to the next one.
 */
export default function IssueAssistant({ issue }) {
  const { user } = useAuth();
  const location = useLocation();
  const status = useAIStatus();

  return (
    <section aria-labelledby="ai-heading" className="card mt-8 p-4">
      <h2 id="ai-heading" className="font-bold">Ask AI about this issue</h2>

      {!user && (
        <p className="mt-2 text-sm text-ink-muted">
          <Link to="/login" state={{ from: location }} className="link">Sign in</Link> to use AI
          summaries and chat. You also need your own AI provider key and a connected GitHub account.
        </p>
      )}

      {user && status.isPending && <Skeleton className="mt-3 h-16 w-full" />}

      {user && status.isError && (
        <p role="alert" className="mt-2 text-sm text-ink-muted">
          We could not check whether AI is set up for your account.{' '}
          <button type="button" onClick={() => status.refetch()} className="font-medium underline">Try again</button>
        </p>
      )}

      {status.data && !status.data.ready && (
        <div className="mt-2">
          <p className="text-sm text-ink-muted">AI summaries and chat need both of these:</p>
          <AIRequirements status={status.data} />
        </div>
      )}

      {status.data?.ready && <Summary issue={issue} />}
      {status.data && <Chat issue={issue} ready={status.data.ready} />}
    </section>
  );
}

function Summary({ issue }) {
  const summarize = useSummarizeIssue();
  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => summarize.run({ owner: issue.owner, repo: issue.repoName, number: issue.number })}
        disabled={summarize.isPending}
        className="btn btn-primary btn-sm"
      >
        {summarize.isPending ? 'Summarizing…' : 'Summarize this issue'}
      </button>
      {summarize.isError && <AIError error={summarize.error} />}
      {summarize.data && (
        <div className="rounded-lg border border-line bg-primary-soft mt-3 p-3">
          <h3 className="mb-2 text-sm font-bold">AI summary</h3>
          <Markdown baseUrl={issue.htmlUrl}>{summarize.data.summary}</Markdown>
        </div>
      )}
    </div>
  );
}

function Chat({ issue, ready }) {
  const target = { repoFullName: issue.repoFullName, issueNumber: issue.number };
  const conversation = useAIConversation(target);
  const ask = useAskAI(target);
  const messages = conversation.data?.messages ?? [];
  const pendingQuestion = ask.isPending ? ask.variables.question : null;
  const log = useRef(null);

  // Keep the newest message in view, also when an old conversation is loaded
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages.length, pendingQuestion]);

  return (
    <>
      {conversation.isError && (
        <p role="alert" className="mt-3 text-sm text-ink-muted">
          We could not load your earlier messages.{' '}
          <button type="button" onClick={() => conversation.refetch()} className="font-medium underline">Try again</button>
        </p>
      )}

      {(messages.length > 0 || pendingQuestion) && (
        <ol ref={log} role="log" aria-label="Conversation" tabIndex={0} className="mt-4 max-h-[28rem] space-y-3 overflow-y-auto">
          {messages.map((message, index) => (
            <Message key={index} role={message.role}>
              {message.role === 'user' ? (
                <p className="whitespace-pre-wrap break-words text-sm">{message.content}</p>
              ) : (
                <Markdown baseUrl={issue.htmlUrl}>{message.content}</Markdown>
              )}
            </Message>
          ))}
          {pendingQuestion && (
            <>
              <Message role="user">
                <p className="whitespace-pre-wrap break-words text-sm">{pendingQuestion}</p>
              </Message>
              <Message role="assistant">
                <p role="status" className="animate-pulse text-sm text-ink-muted">Thinking… this can take up to a minute.</p>
              </Message>
            </>
          )}
        </ol>
      )}

      {ask.isError && <AIError error={ask.error} />}
      {ready && (
        <QuestionForm
          // Wait for the history, or the first question would start a second conversation next to it
          busy={ask.isPending || conversation.isPending}
          sending={ask.isPending}
          onAsk={(question, clear) =>
            ask.run({ question, conversationId: conversation.data?.conversationId }, { onSuccess: clear })
          }
          onEdit={() => ask.isError && ask.reset()}
        />
      )}
      {ready && (
        <p className="mt-2 text-xs text-ink-muted">
          AI answers can be wrong. Check them against the project’s own documentation and maintainers.
        </p>
      )}
    </>
  );
}

function Message({ role, children }) {
  return (
    <li className={`rounded-md p-3 ${role === 'user' ? 'bg-primary-soft' : 'bg-sunken'}`}>
      <p className="mb-1 text-xs font-semibold text-ink-muted">{role === 'user' ? 'You' : 'AI'}</p>
      {children}
    </li>
  );
}

// The question stays in the field until it was answered, so a failed request never loses it
function QuestionForm({ busy, sending, onAsk, onEdit }) {
  const [question, setQuestion] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    const text = question.trim();
    if (text && !busy) onAsk(text, () => setQuestion(''));
  }

  return (
    <form className="mt-3 flex gap-2" onSubmit={handleSubmit}>
      <input
        aria-label="Your question"
        value={question}
        onChange={(e) => {
          setQuestion(e.target.value);
          onEdit();
        }}
        readOnly={sending}
        maxLength={3000}
        placeholder="How do I set this repo up?"
        required
        className="field min-w-0 flex-1 read-only:opacity-60"
      />
      <button
        type="submit"
        disabled={busy}
        className="btn btn-secondary"
      >
        {sending ? 'Asking…' : 'Ask'}
      </button>
    </form>
  );
}
