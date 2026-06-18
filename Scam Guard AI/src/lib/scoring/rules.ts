import type { RiskCategory, Signal, SmsInput } from "./types";

// ---------------------------------------------------------------------------
// Lexicons & helpers
// ---------------------------------------------------------------------------

const URL_REGEX = /\b((?:https?:\/\/)?(?:[a-z0-9\u00a1-\uffff-]+\.)+[a-z\u00a1-\uffff]{2,}(?:\/[^\s]*)?)/gi;
const IP_URL_REGEX = /\b(?:https?:\/\/)?(?:\d{1,3}\.){3}\d{1,3}(?:[:/][^\s]*)?/i;

const URL_SHORTENERS = [
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly",
  "rebrand.ly", "cutt.ly", "shorturl.at", "rb.gy", "tiny.cc", "t.ly",
];

// TLDs disproportionately abused in smishing campaigns.
const SUSPICIOUS_TLDS = [
  ".xyz", ".top", ".click", ".zip", ".mov", ".country", ".gq", ".cf",
  ".tk", ".ml", ".ga", ".work", ".live", ".rest", ".cam", ".sbs",
  ".lol", ".info", ".icu", ".buzz",
];

const URGENCY_TERMS = [
  "urgent", "immediately", "act now", "right now", "as soon as possible",
  "within 24 hours", "within 24hrs", "expires today", "expires soon",
  "final notice", "last warning", "suspend", "suspended", "locked",
  "deactivat", "verify now", "confirm now", "limited time", "hurry",
  "your account will be", "failure to", "avoid penalty",
];

const IMPERSONATION_BRANDS = [
  "paypal", "apple", "icloud", "amazon", "netflix", "irs", "usps",
  "fedex", "ups", "dhl", "bank of america", "chase", "wells fargo",
  "citibank", "hsbc", "barclays", "coinbase", "microsoft", "google",
  "venmo", "zelle", "social security", "medicare", "hmrc", "dvla",
  "royal mail", "an post", "revenue", "post office", "walmart", "costco",
];

const FINANCIAL_ASK_TERMS = [
  "gift card", "google play card", "itunes card", "steam card",
  "bitcoin", "btc", "crypto", "wire transfer", "western union",
  "bank details", "account number", "routing number", "sort code",
  "card number", "cvv", "social security number", "ssn", "send money",
  "pay a fee", "processing fee", "release fee", "customs fee",
];

const CREDENTIAL_TERMS = [
  "verification code", "verify your", "confirm your identity",
  "one-time", "one time password", "otp", "login", "log in", "sign in",
  "password", "your pin", "reset your", "update your payment",
  "confirm your account", "validate your",
];

const PRIZE_TERMS = [
  "you won", "you've won", "you have won", "congratulations", "winner",
  "claim your prize", "claim your reward", "free gift", "free iphone",
  "gift waiting", "lottery", "lucky winner", "selected", "voucher",
  "cash prize", "reward points expir",
];

const PROMO_TERMS = [
  "sale", "discount", "% off", "coupon", "deal", "offer", "promo code",
  "subscribe", "unsubscribe", "shop now", "buy now", "new arrival",
];

const lower = (s: string) => s.toLowerCase();

function findTerms(haystack: string, terms: string[]): string[] {
  const hits: string[] = [];
  for (const t of terms) if (haystack.includes(t)) hits.push(t);
  return hits;
}

function extractUrls(body: string): string[] {
  const matches = body.match(URL_REGEX) ?? [];
  // Filter out things that are just sentence fragments without a dot+tld.
  return matches.filter((m) => /\.[a-z\u00a1-\uffff]{2,}/i.test(m));
}

/** Detect mixed-script (e.g. Cyrillic chars inside otherwise Latin tokens). */
function hasHomoglyphs(text: string): string[] {
  const hits: string[] = [];
  for (const token of text.split(/\s+/)) {
    const hasLatin = /[a-z]/i.test(token);
    const hasConfusable = /[\u0400-\u04FF\u0370-\u03FF\u2010-\u2027\uFF00-\uFFEF]/.test(token);
    if (hasLatin && hasConfusable) hits.push(token);
  }
  return hits;
}

/** True if the body contains any link: domain, raw IP, or known shortener. */
function hasAnyLink(body: string): boolean {
  if (extractUrls(body).length > 0) return true;
  if (IP_URL_REGEX.test(body)) return true;
  const lb = lower(body);
  return URL_SHORTENERS.some((s) => lb.includes(s));
}



// ---------------------------------------------------------------------------
// Rule definitions — each returns a Signal (hit may be false).
// ---------------------------------------------------------------------------

type Rule = (input: SmsInput) => Signal;

const mk = (
  id: string,
  label: string,
  category: RiskCategory,
  points: number,
  evidence: string[],
): Signal => ({ id, label, category, points: evidence.length ? points : 0, hit: evidence.length > 0, evidence });

const rules: Rule[] = [
  function urlPresence(input) {
    const urls = extractUrls(input.body);
    return mk("url_present", "Contains a link", "spam", 6, urls.slice(0, 3));
  },

  function urlShortener(input) {
    const body = lower(input.body);
    const hits = URL_SHORTENERS.filter((s) => body.includes(s));
    return mk("url_shortener", "Shortened / cloaked link", "smishing", 26, hits);
  },

  function ipUrl(input) {
    const m = input.body.match(IP_URL_REGEX);
    return mk("url_ip", "Raw IP-address link", "phishing", 38, m ? [m[0]] : []);
  },

  function punycode(input) {
    const hits = (input.body.match(/xn--[a-z0-9-]+/gi) ?? []);
    return mk("url_punycode", "Punycode / lookalike domain", "phishing", 44, hits);
  },

  function suspiciousTld(input) {
    const urls = extractUrls(input.body).map(lower);
    const hits: string[] = [];
    for (const u of urls)
      for (const tld of SUSPICIOUS_TLDS)
        if (u.includes(tld + "/") || u.endsWith(tld) || u.includes(tld + "?")) hits.push(u);
    return mk("url_tld", "Suspicious top-level domain", "phishing", 26, [...new Set(hits)]);
  },

  function urgency(input) {
    return mk("urgency", "Urgency / pressure language", "phishing", 18, findTerms(lower(input.body), URGENCY_TERMS));
  },

  function impersonation(input) {
    const body = lower(`${input.sender} ${input.body}`);
    const brands = findTerms(body, IMPERSONATION_BRANDS);
    const hasLink = hasAnyLink(input.body);
    // Brand mention alone is weak; brand + link/action is the impersonation pattern.
    const points = hasLink ? 32 : 10;
    const evidence = brands.length ? (hasLink ? brands.map((b) => `${b} + link`) : brands) : [];
    return mk("impersonation", "Brand impersonation pattern", "impersonation", points, evidence);
  },

  function financialAsk(input) {
    return mk("financial_ask", "Requests money / financial data", "financial_scam", 38, findTerms(lower(input.body), FINANCIAL_ASK_TERMS));
  },

  function credentialAsk(input) {
    const body = lower(input.body);
    const terms = findTerms(body, CREDENTIAL_TERMS);
    const hasLink = hasAnyLink(input.body);
    // A bare OTP with no link is usually legitimate (a real 2FA code).
    const points = hasLink ? 28 : 8;
    const evidence = terms.length ? (hasLink ? terms.map((t) => `${t} + link`) : terms) : [];
    return mk("credential_ask", "Credential / OTP harvesting", "phishing", points, evidence);
  },

  function prize(input) {
    return mk("prize", "Prize / lottery bait", "prize_scam", 30, findTerms(lower(input.body), PRIZE_TERMS));
  },

  function promo(input) {
    return mk("promo", "Marketing / promotional", "promotion", 8, findTerms(lower(input.body), PROMO_TERMS));
  },

  function genericGreeting(input) {
    const body = lower(input.body);
    const hits = ["dear customer", "dear user", "dear client", "dear member", "valued customer"].filter((g) => body.includes(g));
    return mk("generic_greeting", "Generic / impersonal greeting", "spam", 8, hits);
  },

  function senderAnomaly(input) {
    const s = input.sender.trim();
    const evidence: string[] = [];
    if (/@/.test(s)) evidence.push("email-style sender");
    if (/^\+?\d{11,}$/.test(s.replace(/\s/g, ""))) evidence.push("long unfamiliar number");
    if (/[a-z]/i.test(s) && /\d/.test(s) && s.length > 8) evidence.push("alphanumeric spoof ID");
    return mk("sender_anomaly", "Suspicious sender", "smishing", 10, evidence);
  },

  function homoglyph(input) {
    return mk("homoglyph", "Unicode obfuscation / homoglyphs", "phishing", 30, hasHomoglyphs(input.body));
  },

  function obfuscation(input) {
    // Excessive spacing inside words ("v e r i f y") or symbol stuffing.
    const spaced = (input.body.match(/\b(?:[a-z]\s){3,}[a-z]\b/gi) ?? []);
    const symbols = (input.body.match(/[^\w\s.,!?@:/'-]/g) ?? []);
    const evidence: string[] = [];
    if (spaced.length) evidence.push(...spaced.slice(0, 2));
    if (symbols.length > 6) evidence.push(`${symbols.length} unusual symbols`);
    return mk("obfuscation", "Text obfuscation", "spam", 18, evidence);
  },
];

/** Run every rule and return the full signal set (hits and misses). */
export function runRules(input: SmsInput): Signal[] {
  return rules.map((r) => r(input));
}
