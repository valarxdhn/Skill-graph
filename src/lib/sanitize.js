export const MAX_RESUME_LENGTH = 8000;

const URL_REGEX =
  /\b(?:https?:\/\/|www\.)[^\s<>()]+|\b(?:linkedin\.com|github\.com)\/[^\s<>()]+/gi;

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

// Matches common international and local phone numbers (at least 7 digits).
const PHONE_REGEX =
  /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]?\d{3,4}[\s.-]?\d{3,4}\b/g;

// Matches typical street address lines (e.g. "123 Main Street", "42B Park Ave, Apt 4").
const ADDRESS_LINE_REGEX =
  /^\s*(?:\d+[A-Za-z]?\s+[A-Za-z0-9.\s'-]+\b(?:street|st|avenue|ave|road|rd|boulevard|blvd|lane|ln|drive|dr|court|ct|way|place|pl|parkway|pkwy)\b\.?|p\.?\s*o\.?\s*box\s+\d+).*$/gim;

/**
 * Strip common PII (emails, phones, URLs, street address lines) from resume text,
 * collapse excessive whitespace, and cap length at MAX_RESUME_LENGTH.
 * Note: Personal names cannot be reliably stripped via regex alone.
 *
 * @param {string} text
 * @returns {string}
 */
export function sanitizeResumeText(text) {
  if (typeof text !== "string" || text.length === 0) {
    return "";
  }

  const cleaned = text
    .replace(URL_REGEX, " ")
    .replace(EMAIL_REGEX, " ")
    .replace(PHONE_REGEX, " ")
    .replace(ADDRESS_LINE_REGEX, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\r?\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (cleaned.length <= MAX_RESUME_LENGTH) {
    return cleaned;
  }
  return cleaned.slice(0, MAX_RESUME_LENGTH).trim();
}
