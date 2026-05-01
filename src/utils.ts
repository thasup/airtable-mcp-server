export const CHARACTER_LIMIT = 30000;

export function handleAirtableError(error: unknown): string {
  if (error instanceof Error) return `Error: ${error.message}`;
  return `Error: ${String(error)}`;
}

export function truncateIfNeeded(text: string, hint = ""): string {
  if (text.length <= CHARACTER_LIMIT) return text;
  const suffix = hint
    ? `\n\n[Output truncated at ${CHARACTER_LIMIT} characters. ${hint}]`
    : `\n\n[Output truncated at ${CHARACTER_LIMIT} characters. Use filters or pagination to narrow results.]`;
  return text.slice(0, CHARACTER_LIMIT) + suffix;
}

export function jsonResponse(data: unknown, truncationHint = ""): string {
  const text = JSON.stringify(data, null, 2);
  return truncateIfNeeded(text, truncationHint);
}
