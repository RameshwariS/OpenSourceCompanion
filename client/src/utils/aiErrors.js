import { getErrorMessage } from './getErrorMessage';

// In production the server hides the text of 5xx errors, but it still sends the code.
const MESSAGES = {
  AI_TIMEOUT: 'The AI provider took too long to answer. Your question is still here, so you can try again.',
  AI_PROVIDER_DOWN: 'The AI provider is having problems right now. Please try again later.',
  AI_EMPTY_ANSWER: 'The AI provider sent back an empty answer. Please try again.',
  AI_QUOTA: 'Your AI provider says its rate limit or quota is used up. Wait a while, or check your plan with the provider.',
  GITHUB_UNREACHABLE: 'We could not load this issue from GitHub for the AI. Please try again later.',
};

// What the user can do about it. Codes that are not listed here only need a retry.
const FIX = {
  AI_KEY_MISSING: 'key',
  AI_INVALID_KEY: 'key',
  AI_INVALID_MODEL: 'key',
  GITHUB_REQUIRED: 'github',
  GITHUB_RECONNECT: 'github',
};

export const getAIErrorCode = (err) => err?.response?.data?.code ?? null;

/** @returns {{ message: string, fix: 'key' | 'github' | null }} */
export function describeAIError(err) {
  const code = getAIErrorCode(err);
  return { message: MESSAGES[code] ?? getErrorMessage(err), fix: FIX[code] ?? null };
}
