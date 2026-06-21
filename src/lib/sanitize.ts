/** Strip HTML/script from user-generated text before display. */

const HTML_TAG = /<[^>]*>/g;
const SCRIPTish = /javascript:|data:text\/html|on\w+\s*=/gi;

export function sanitizeUserText(input: string | null | undefined): string {
  if (!input) return "";
  return input
    .replace(HTML_TAG, "")
    .replace(SCRIPTish, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}
