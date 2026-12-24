import { useState } from 'react';
import { useAIStatus, useDeleteAIKey, useSaveAIKey } from '../hooks/useAI';
import { describeAIError } from '../utils/aiErrors';
import AIRequirements from './AIRequirements';
import FormField from './FormField';
import { Skeleton } from './Skeleton';

const NAMES = { openai: 'OpenAI', gemini: 'Google Gemini', anthropic: 'Anthropic Claude' };
const select =
  'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 dark:border-slate-700 dark:bg-slate-900';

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
    <section id="ai" className="mt-10 scroll-mt-6 border-t border-slate-200 pt-6 dark:border-slate-800">
      <h2 className="text-xl font-semibold">AI features</h2>
      <p className="mt-1 text-sm text-slate-500">
        Issue summaries and chat need <strong>both</strong> an AI provider key and a connected GitHub account.
      </p>

      {status.isPending && <Skeleton className="mt-3 h-24 w-full" />}
      {status.isError && (
        <p role="alert" className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          We could not check your AI setup.{' '}
          <button type="button" onClick={() => status.refetch()} className="font-medium underline">Try again</button>
        </p>
      )}
      {status.data && (
        <div className="mt-3 rounded-lg border border-slate-200 px-4 py-2 dark:border-slate-800">
          <AIRequirements status={status.data} showKeyAction={false} />
          {status.data.ready && (
            <p className="pb-2 text-sm text-emerald-700 dark:text-emerald-400">You are all set. Open any issue to use AI.</p>
          )}
        </div>
      )}

      <h3 className="mt-6 font-semibold">{status.data?.key.configured ? 'Replace your key' : 'Add a provider key'}</h3>
      <p className="mt-1 text-sm text-slate-500">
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
          <button type="submit" disabled={busy} className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-60">
            {save.isPending ? 'Checking key…' : 'Validate and save'}
          </button>
          {status.data?.key.configured && (
            <button type="button" onClick={handleRemove} disabled={busy} className="rounded-md border border-slate-300 px-4 py-2 text-sm disabled:opacity-60 dark:border-slate-700">
              {remove.isPending ? 'Removing…' : 'Remove key'}
            </button>
          )}
        </div>
        {error && (
          <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{describeAIError(error).message}</p>
        )}
        {!error && save.isSuccess && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">Key checked and saved.</p>}
        {!error && remove.isSuccess && <p role="status" className="text-sm text-slate-600 dark:text-slate-400">Key removed.</p>}
      </form>
    </section>
  );
}
