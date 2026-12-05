export const WHATSAPP_ALERT_MESSAGE =
  "I got a call that sounds like one of our family asking for money urgently. I think it may be an AI voice-cloning scam. Please call me right now.";

/**
 * Builds a WhatsApp deep-link with pre-filled alert text.
 * Strips non-digits; prefixes 91 for 10-digit Indian mobile numbers.
 * Falls back to a contact-picker URL if no number is saved.
 */
export function buildWhatsAppUrl(rawNumber?: string): string {
  const digits = (rawNumber ?? "").replace(/\D/g, "");
  const encodedText = encodeURIComponent(WHATSAPP_ALERT_MESSAGE);

  if (!digits) {
    return `https://wa.me/?text=${encodedText}`;
  }

  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodedText}`;
}
