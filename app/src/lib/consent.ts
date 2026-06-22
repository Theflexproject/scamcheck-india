/**
 * DPDP consent register + retention/grievance constants.
 *
 * The consent notice is itemized and plain-language (DPDP §6). Items are shown
 * with an explicit affirmative action (no pre-ticked boxes). Bump
 * CONSENT_VERSION whenever the items change so re-consent is captured.
 *
 * ⚠️ Contact details + final wording require lawyer review before launch.
 */
import type { Locale } from "@/lib/i18n";

export const CONSENT_VERSION = "2026-06-22";

/** Ephemeral PII (raw input) lifetime before auto-purge. Short by design. */
export const PII_TTL_MINUTES = 60;

/** Anonymized logs retained at least this long (DPDP mandate), then purgeable. */
export const LOG_RETENTION_DAYS = 365;

export interface ConsentItem {
  id: string;
  purpose: Record<Locale, string>;
  data: Record<Locale, string>;
}

export const CONSENT_ITEMS: ConsentItem[] = [
  {
    id: "analyze_input",
    purpose: {
      en: "To check whether what you submitted is likely a scam.",
      hi: "यह जाँचने के लिए कि आपने जो भेजा वह धोखाधड़ी है या नहीं।",
    },
    data: {
      en: "The message, link, UPI ID, or screenshot you submit.",
      hi: "आपके द्वारा भेजा गया संदेश, लिंक, UPI आईडी या स्क्रीनशॉट।",
    },
  },
  {
    id: "ephemeral_pii",
    purpose: {
      en: "Your raw input is stored encrypted only briefly, then auto-deleted.",
      hi: "आपका मूल इनपुट केवल थोड़े समय के लिए एन्क्रिप्टेड रूप में रखा जाता है, फिर अपने-आप हटा दिया जाता है।",
    },
    data: {
      en: `Raw input, encrypted, deleted within ${PII_TTL_MINUTES} minutes.`,
      hi: `मूल इनपुट, एन्क्रिप्टेड, ${PII_TTL_MINUTES} मिनट के भीतर हटा दिया जाता है।`,
    },
  },
  {
    id: "anonymized_logs",
    purpose: {
      en: "We keep anonymized, hashed fraud signals to protect others and meet legal duties.",
      hi: "दूसरों की सुरक्षा और कानूनी कर्तव्यों के लिए हम अनाम, हैश किए गए धोखाधड़ी संकेत रखते हैं।",
    },
    data: {
      en: `Hashed identifiers + verdict only (no raw PII), kept ≥ ${LOG_RETENTION_DAYS} days even after you erase your account.`,
      hi: `केवल हैश किए गए पहचानकर्ता + नतीजा (कोई मूल PII नहीं), खाता मिटाने के बाद भी ≥ ${LOG_RETENTION_DAYS} दिन रखे जाते हैं।`,
    },
  },
  {
    id: "account_and_payments",
    purpose: {
      en: "If you sign in or pay, to manage your account and unlock deep checks.",
      hi: "यदि आप साइन इन या भुगतान करते हैं, तो आपके खाते का प्रबंधन और गहरी जाँच अनलॉक करने के लिए।",
    },
    data: {
      en: "Your email; payment records (payment processed by Razorpay).",
      hi: "आपका ईमेल; भुगतान रिकॉर्ड (भुगतान Razorpay द्वारा संसाधित)।",
    },
  },
];

/** Published grievance officer (DPDP). PLACEHOLDER — confirm before launch. */
export const GRIEVANCE_OFFICER = {
  name: "Grievance Officer, ScamCheck India",
  email: "grievance@venturexindia.com",
  responseWindowDays: 30,
} as const;

/** Where users can escalate (Data Protection Board of India). */
export const DPBI_INFO = {
  en: "If unresolved, you may complain to the Data Protection Board of India (DPBI).",
  hi: "यदि समाधान न हो, तो आप भारतीय डेटा संरक्षण बोर्ड (DPBI) से शिकायत कर सकते हैं।",
} as const;
