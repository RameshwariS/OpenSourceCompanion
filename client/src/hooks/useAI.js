import { useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as aiApi from '../api/ai';
import { useAuth } from '../context/AuthContext';
import { getAIErrorCode } from '../utils/aiErrors';

const STATUS_KEY = ['ai-status'];
const conversationKey = ({ repoFullName, issueNumber }) => ['ai-conversation', repoFullName, issueNumber];

/** Which of the two requirements (provider key, connected GitHub account) are met. Never asks for guests. */
export function useAIStatus() {
  const { user } = useAuth();
  return useQuery({ queryKey: STATUS_KEY, queryFn: aiApi.getAIStatus, enabled: Boolean(user), staleTime: 60_000 });
}

export function useSaveAIKey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: aiApi.saveAIKey,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: STATUS_KEY }),
  });
}

export function useDeleteAIKey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: aiApi.deleteAIKey,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: STATUS_KEY }),
  });
}

// The key can disappear in another tab. If the server says so, show the setup steps again.
function useRefreshStatusOnError() {
  const queryClient = useQueryClient();
  return (err) => {
    if (['AI_KEY_MISSING', 'GITHUB_REQUIRED'].includes(getAIErrorCode(err))) {
      queryClient.invalidateQueries({ queryKey: STATUS_KEY });
    }
  };
}

/**
 * Runs a mutation unless one is already on its way. `isPending` reaches the button one render too late
 * for a fast double click or double Enter, and every extra AI request costs the user money.
 */
function useSingleFlight(mutation) {
  const busy = useRef(false);
  return (variables, options) => {
    if (busy.current) return;
    busy.current = true;
    mutation
      .mutateAsync(variables)
      .then(options?.onSuccess, () => {}) // the error is on mutation.error, where the UI shows it
      .finally(() => {
        busy.current = false;
      });
  };
}

export function useSummarizeIssue() {
  const mutation = useMutation({ mutationFn: aiApi.summarizeIssue, onError: useRefreshStatusOnError() });
  return { ...mutation, run: useSingleFlight(mutation) };
}

export function useAIConversation(issue) {
  const { user } = useAuth();
  return useQuery({
    queryKey: conversationKey(issue),
    queryFn: () => aiApi.getAIConversation(issue),
    enabled: Boolean(user),
    staleTime: Infinity, // only this page changes it, and it updates the cache itself
  });
}

export function useAskAI(issue) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: ({ question, conversationId }) =>
      aiApi.askAI({ ...issue, question, ...(conversationId && { conversationId }) }),
    // Append instead of replacing: the server only returns the latest messages
    onSuccess: (result, { question }) =>
      queryClient.setQueryData(conversationKey(issue), (old) => ({
        conversationId: result.conversationId,
        messages: [...(old?.messages ?? []), { role: 'user', content: question }, { role: 'assistant', content: result.answer }],
      })),
    onError: useRefreshStatusOnError(),
  });
  return { ...mutation, run: useSingleFlight(mutation) };
}
