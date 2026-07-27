const OTP_REGEX = /\b\d{4,8}\b/g;
const CONTEXT_HINTS = ["otp", "code", "verification", "verify", "password", "pin", "passcode"];

export interface OtpResult {
  isOtp: boolean;
  otp: string | null;
}

/**
 * Server-side OTP detection, mirroring the Android OtpExtractor. Run as defense in depth
 * so the dashboard's "latest OTP" view never fully trusts client-supplied classification.
 */
export function extractOtp(title: string | null | undefined, message: string | null | undefined): OtpResult {
  const text = `${title ?? ""} ${message ?? ""}`;
  const candidates = Array.from(text.matchAll(OTP_REGEX)).map((m) => m[0]);
  if (candidates.length === 0) {
    return { isOtp: false, otp: null };
  }

  const lower = text.toLowerCase();
  const hinted = candidates.find((candidate) => {
    const idx = text.indexOf(candidate);
    const windowStart = Math.max(0, idx - 30);
    const window = lower.substring(windowStart, idx);
    return CONTEXT_HINTS.some((hint) => window.includes(hint));
  });

  const chosen = hinted ?? candidates.reduce((longest, c) => (c.length > longest.length ? c : longest), candidates[0]);
  return { isOtp: true, otp: chosen };
}
