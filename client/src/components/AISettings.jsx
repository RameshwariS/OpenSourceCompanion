import { useState } from 'react';
import { useAIStatus, useDeleteAIKey, useSaveAIKey } from '../hooks/useAI';
import { describeAIError } from '../utils/aiErrors';
import AIRequirements from './AIRequirements';
import FormField from './FormField';
import { Skeleton } from './Skeleton';

const NAMES = { openai: 'OpenAI', gemini: 'Google Gemini', anthropic: 'Anthropic Claude' };
const select =
  'field mt-1 w-full';

/** AI features need a provider key and a connected GitHub account. This section shows and manages both. */
export default function AISettings() {
  const status = useAIStatus();
  const save = useSaveAIKey();
  const remove = useDeleteAIKey();
  const [provider, setProvider] = useState('openai');
  const [model, setModel] = useState('');
  const [apiKey, setApiKey] = useState('');

  const defaultModel = status.data?.providers.find((p) => p.id === provider)?.defaultModel;
  const busy = save.isPending || remove.isPending;
  const error = save.error ?? remove.error;

  function handleSave(e) {
    e.preventDefault();
    if (busy) return;
    remove.reset();
    // An empty model means "the default for this provider", which the server fills in
    save.mutate({ provider, apiKey, ...(model.trim() && { model: model.trim() }) }, { onSuccess: () => setApiKey('') });
  }

  function handleRemove() {
    save.reset();
    remove.mutate();
  }

  return (
    <section id="ai" className="mt-10 scroll-mt-6 border-t border-line pt-6">
      <h2 className="text-xl font-bold">AI features</h2>
      <p className="mt-1 text-sm text-ink-muted">
        Issue summaries and chat need <strong>both</strong> an AI provider key and a connected GitHub account.
      </p>

      {status.isPending && <Skeleton className="mt-3 h-24 w-full" />}
      {status.isError && (
        <p role="alert" className="mt-3 text-sm text-ink-muted">
          We could not check your AI setup.{' '}
          <button type="button" onClick={() => status.refetch()} className="font-medium underline">Try again</button>
        </p>
      )}
      {status.data && (
        <div className="card mt-3 px-4 py-2">
          <AIRequirements status={status.data} showKeyAction={false} />
          {status.data.ready && (
            <p className="pb-2 text-sm text-primary">You are all set. Open any issue to use AI.</p>
          )}
        </div>
      )}

      <h3 className="mt-6 font-bold">{status.data?.key.configured ? 'Replace your key' : 'Add a provider key'}</h3>
      <p className="mt-1 text-sm text-ink-muted">
        We send one small test request to check the key. It is encrypted before storage and never shown again in full.
      </p>
      <form onSubmit={handleSave} className="mt-4 space-y-3">
        <div>
          <label htmlFor="llm-provider" className="block text-sm font-medium">Provider</label>
          <select
            id="llm-provider"
            value={provider}
            onChange={(e) => {
              setProvider(e.target.value);
              setModel(''); // a model name only means something to its own provider
            }}
            className={select}
          >
            {Object.entries(NAMES).map(([id, name]) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </select>
        </div>
        <FormField
          id="llm-model"
          label="Model (optional)"
          placeholder={defaultModel ? `Default: ${defaultModel}` : undefined}
          value={model}
          onChange={(e) => setModel(e.target.value)}
          maxLength={120}
        />
        <FormField id="llm-api-key" label="API key" type="password" autoComplete="new-password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} maxLength={500} required />
        <div className="flex gap-3">
          <button type="submit" disabled={busy} className="btn btn-primary">
            {save.isPending ? 'Checking key…' : 'Validate and save'}
          </button>
          {status.data?.key.configured && (
            <button type="button" onClick={handleRemove} disabled={busy} className="btn btn-secondary">
              {remove.isPending ? 'Removing…' : 'Remove key'}
            </button>
          )}
        </div>
        {error && (
          <p role="alert" className="notice notice-danger">{describeAIError(error).message}</p>
        )}
        {!error && save.isSuccess && <p role="status" className="text-sm text-primary">Key checked and saved.</p>}
        {!error && remove.isSuccess && <p role="status" className="text-sm text-ink-muted">Key removed.</p>}
      </form>
    </section>
  );
}
