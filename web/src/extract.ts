// Pulls contact details out of a job message so the user can check them on PDRM Semak Mule,
// and rewrites them as the placeholders the model was trained and tested with.
// Added during LaunchPad Hacks (30 Nov to 4 Dec 2026).

export type DetailKind = 'phone' | 'account' | 'link' | 'email' | 'handle';

export interface Detail {
  kind: DetailKind;
  value: string; // as written in the message
  start: number;
  end: number;
}

const BANK_WORDS =
  /(maybank|cimb|public\s*bank|pbb|rhb|hong\s*leong|hlb|ambank|bank\s*islam|bsn|bank\s*rakyat|affin|alliance|uob|ocbc|hsbc|standard\s*chartered|agrobank|muamalat|gxbank|aeon\s*bank|boost\s*bank|tng|touch\s*'?n\s*go|akaun|account|acc\b|a\/c|no\.?\s*akaun|bank)/i;

// Malaysian mobile numbers (01x) and landlines (03, 04 ... 09), with or without +60 / 60.
const MOBILE = /(?<![\d+])(?:\+?6\s?0\s?|0)1\d[\s-]?\d{3,4}[\s-]?\d{4}(?!\d)/g;
const LANDLINE = /(?<![\d+])(?:\+?6\s?0\s?|0)[3-9]\d?[\s-]?\d{3,4}[\s-]?\d{4}(?!\d)/g;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const LINK =
  /(?:https?:\/\/|www\.)[^\s<>"')]+|\b(?:wa\.me|t\.me|bit\.ly|tinyurl\.com|s\.id|linktr\.ee|forms\.gle|chat\.whatsapp\.com)\/[^\s<>"')]+/gi;
const HANDLE = /(?<![\w.])@[A-Za-z][A-Za-z0-9_]{4,31}\b/g;
const DIGIT_RUN = /(?<![\d+])\d(?:[\s-]?\d){7,18}(?!\d)/g;

function overlaps(a: { start: number; end: number }, list: { start: number; end: number }[]) {
  return list.some((b) => a.start < b.end && b.start < a.end);
}

function collect(text: string, re: RegExp, kind: DetailKind, taken: Detail[]): Detail[] {
  const out: Detail[] = [];
  for (const m of text.matchAll(re)) {
    const d = { kind, value: m[0].replace(/[.,;:!?]+$/, ''), start: m.index!, end: m.index! + m[0].length };
    d.end = d.start + d.value.length;
    if (!overlaps(d, taken) && !overlaps(d, out)) out.push(d);
  }
  return out;
}

export function findDetails(text: string): Detail[] {
  const found: Detail[] = [];
  // Order matters: links and e-mails can contain digits and @.
  found.push(...collect(text, LINK, 'link', found));
  // A wa.me link is a phone number in disguise: also list the number so it can be checked.
  for (const l of [...found]) {
    const m = /wa\.me\/\+?(\d{9,13})/i.exec(l.value);
    if (m) found.push({ kind: 'phone', value: m[1], start: l.start, end: l.end });
  }
  found.push(...collect(text, EMAIL, 'email', found));
  found.push(...collect(text, MOBILE, 'phone', found));
  found.push(...collect(text, LANDLINE, 'phone', found));
  for (const d of collect(text, DIGIT_RUN, 'account', found)) {
    const digits = d.value.replace(/\D/g, '').length;
    const before = text.slice(Math.max(0, d.start - 40), d.start);
    if (BANK_WORDS.test(before) || digits >= 10) found.push(d);
  }
  found.push(...collect(text, HANDLE, 'handle', found));
  return found.sort((a, b) => a.start - b.start);
}

/** Digits only, for copying into Semak Mule (which expects plain numbers). */
export function lookupValue(d: Detail): string {
  if (d.kind === 'phone') {
    let n = d.value.replace(/\D/g, '');
    if (n.startsWith('60')) n = '0' + n.slice(2);
    return n;
  }
  if (d.kind === 'account') return d.value.replace(/\D/g, '');
  return d.value;
}

/** Can this detail be searched on PDRM Semak Mule? (phone numbers and bank accounts only) */
export function checkableOnSemakMule(d: Detail): boolean {
  return d.kind === 'phone' || d.kind === 'account';
}

const PLACEHOLDER: Partial<Record<DetailKind, string>> = {
  phone: '[phone]',
  account: '[account]',
  email: '[email]',
};

/**
 * Replace phone numbers, bank accounts and e-mails with the placeholders used in the
 * training and test data, so a real number is read the same way as a redacted one.
 * Links are left alone: the model's own normaliser already maps them to "url".
 */
export function redactForModel(text: string, details = findDetails(text)): string {
  let out = '';
  let last = 0;
  const links = details.filter((d) => d.kind === 'link');
  for (const d of details) {
    const ph = PLACEHOLDER[d.kind];
    if (!ph || (d.kind !== 'link' && overlaps(d, links))) continue;
    out += text.slice(last, d.start) + ph;
    last = d.end;
  }
  return out + text.slice(last);
}

// Lines that are chat-app furniture rather than message text.
const NOISE_LINE = [
  /^\s*\d{1,2}[:.]\d{2}\s*(am|pm|ptg|pg)?\s*[✓✔√v/]*\s*$/i, // 10:42 pm ✓✓
  /^\s*(today|yesterday|hari ini|semalam|online|typing\.*|sedang menaip\.*)\s*$/i,
  /^\s*(\d{1,2}[:.]\d{2}|\d{1,3}%|4g|5g|lte|volte|wi-?fi)(\s+(\d{1,2}[:.]\d{2}|\d{1,3}%|4g|5g|lte|volte|wi-?fi))*\s*$/i, // status bar
  /^\s*[^\p{L}\p{N}]*\s*$/u, // symbols only
];

export interface OcrText {
  text: string; // message text, to be scored
  sender: string[]; // header lines that are only a phone number (the chat title), not scored
}

const ONLY_PHONE = new RegExp(`^\\s*${MOBILE.source}\\s*$|^\\s*${LANDLINE.source}\\s*$`);

/**
 * Tidy text read from a screenshot: drop timestamps and status-bar lines, strip a
 * trailing time from the last line of a bubble, and join lines into one message.
 * A line that is only a phone number is the chat header (the sender), so it is set
 * aside for checking on Semak Mule rather than scored as part of the message.
 */
export function cleanOcrText(raw: string): OcrText {
  const sender: string[] = [];
  const lines = raw
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => l.replace(/\s+\d{1,2}[:.]\d{2}\s*(am|pm|ptg|pg)?\s*[✓✔√]*\s*$/i, '').trimEnd())
    .filter((l) => l.trim() && !NOISE_LINE.some((re) => re.test(l)))
    .filter((l) => (ONLY_PHONE.test(l) ? (sender.push(l.trim()), false) : true));
  // Line breaks inside a chat bubble are wrapping, not the sender's, so join lines with spaces.
  const text = lines
    .join('\n')
    .replace(/-\n(?=\p{Ll})/gu, '') // word-
    .replace(/\n/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
  return { text, sender };
}
