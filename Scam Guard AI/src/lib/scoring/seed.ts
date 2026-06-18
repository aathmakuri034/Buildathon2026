import type { RiskAction, SmsInput } from "./types";

export interface SeedMessage extends SmsInput {
  id: string;
  /** Short note about why this case is interesting (used in the Edge Cases tab). */
  note: string;
  /** Expected rules-only action band for tests (the AI layer may escalate). */
  expected: RiskAction;
  /** Whether this is an instructive edge case. */
  edgeCase?: boolean;
}

export const SEED_MESSAGES: SeedMessage[] = [
  // ---- Clearly legitimate ----
  {
    id: "legit-otp",
    sender: "MyBank",
    body: "Your verification code is 481920. It expires in 10 minutes. Do not share it with anyone.",
    note: "Real 2FA code: OTP wording but NO link and no urgency-to-click — must stay low risk.",
    expected: "allow",
    edgeCase: true,
  },
  {
    id: "legit-delivery",
    sender: "FedEx",
    body: "Your package was delivered to the front porch at 2:14 PM. Thanks for choosing us.",
    note: "Transactional update, no link, no ask.",
    expected: "allow",
  },
  {
    id: "legit-friend",
    sender: "+15551234567",
    body: "Hey are we still on for dinner at 7? Let me know!",
    note: "Personal message.",
    expected: "allow",
  },

  // ---- Promotional (low) ----
  {
    id: "promo-sale",
    sender: "OLDNAVY",
    body: "Flash sale! 40% off everything this weekend. Shop now: oldnavy.com/sale Reply STOP to unsubscribe.",
    note: "Legit marketing with unsubscribe + brand domain — should not be a false positive.",
    expected: "allow",
  },

  // ---- Smishing / phishing ----
  {
    id: "scam-bank",
    sender: "+447700900123",
    body: "URGENT: Your Bank of America account has been suspended. Verify now to avoid penalty: http://bit.ly/secure-boa",
    note: "Urgency + impersonation + shortener.",
    expected: "delete",
  },
  {
    id: "scam-usps",
    sender: "USPS-Info",
    body: "USPS: your package is held due to unpaid customs fee. Pay now: http://usps-redelivery.top/track",
    note: "Impersonation + customs fee + suspicious TLD.",
    expected: "delete",
  },
  {
    id: "scam-ip",
    sender: "84920",
    body: "Security alert: confirm your identity immediately at http://192.168.44.10/login or your account will be locked.",
    note: "Raw IP link + urgency + credential ask.",
    expected: "quarantine",
  },
  {
    id: "scam-prize",
    sender: "PRIZE-DEPT",
    body: "Congratulations! You won a free iPhone 15. Claim your prize here: tinyurl.com/claim-now before it expires today!",
    note: "Prize bait + shortener + urgency.",
    expected: "quarantine",
  },
  {
    id: "scam-giftcard",
    sender: "+12029990000",
    body: "Hi it's your manager. I'm in a meeting, please buy 3 Google Play gift cards and send me the codes. Will reimburse you.",
    note: "Social engineering, gift cards, NO link — rules must still catch link-free scams.",
    expected: "flag",
    edgeCase: true,
  },

  // ---- Edge cases ----
  {
    id: "edge-homoglyph",
    sender: "Аpple",
    body: "Your Аpple ID was used to sign in. Review activity: http://аpple-id.com/verify",
    note: "Cyrillic 'А' homoglyph in 'Apple' and the domain.",
    expected: "quarantine",
    edgeCase: true,
  },
  {
    id: "edge-punycode",
    sender: "Paypal",
    body: "We limited your account. Restore access: https://xn--pypal-4ve.com/restore",
    note: "Punycode lookalike domain.",
    expected: "quarantine",
    edgeCase: true,
  },
  {
    id: "edge-spaced",
    sender: "Netflix",
    body: "Your payment failed. P l e a s e u p d a t e your payment method: netflix-billing.xyz",
    note: "Spaced-out text to dodge keyword filters + suspicious TLD.",
    expected: "quarantine",
    edgeCase: true,
  },
  {
    id: "edge-mixed-lang",
    sender: "DHL",
    body: "DHL: votre colis est en attente. Confirm address now: dhl-livraison.click/track",
    note: "Mixed-language phishing + suspicious TLD.",
    expected: "quarantine",
    edgeCase: true,
  },
  {
    id: "edge-fake-otp",
    sender: "Amaz0n",
    body: "Your Amazon OTP is 992301. If this wasn't you, secure your account now: http://bit.ly/amz-secure",
    note: "Fake OTP — looks transactional but adds a 'secure now' link (real OTPs never do).",
    expected: "delete",
    edgeCase: true,
  },
];
