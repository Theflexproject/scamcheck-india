/**
 * Lightweight bilingual (English / Hindi) UI strings.
 *
 * Chrome, verdict labels/framings, disclaimers, and playbook section labels live
 * here. Dynamic evidence reasons come from the API in the language the AI
 * produced. The fixed verdict disclaimers (from docs/verdict-rulebook.md) are
 * rendered from here so they are always correct in both languages.
 */
import type { Verdict } from "@/lib/types";

export const LOCALES = ["en", "hi"] as const;
export type Locale = (typeof LOCALES)[number];

export interface Strings {
  appTitle: string;
  tagline: string;
  inputPlaceholder: string;
  uploadScreenshot: string;
  changeScreenshot: string;
  remove: string;
  checkIt: string;
  checking: string;
  emptyError: string;
  verdictHeading: string;
  whyHeading: string;
  screenshotTextHeading: string;
  switchTo: string; // label on the language toggle (shows the OTHER language)
  verdictLabel: Record<Verdict, string>;
  verdictFraming: Record<Verdict, string>;
  disclaimerAlways: string;
  disclaimerNoFlag: string;
  playbookHeading: string;
  branchQuestion: string;
  branchYes: string;
  branchNo: string;
  sourceLabel: string;
  lastVerifiedLabel: string;
  goldenHourBanner: string;
  reviewNote: string;
}

const en: Strings = {
  appTitle: "ScamCheck India",
  tagline: "Paste a suspicious message, link, or screenshot. We'll point out the warning signs.",
  inputPlaceholder: "Paste the message, link, UPI ID, or job offer here…",
  uploadScreenshot: "Upload screenshot",
  changeScreenshot: "Change screenshot",
  remove: "remove",
  checkIt: "Check it",
  checking: "Checking…",
  emptyError: "Paste a message or link, or upload a screenshot first.",
  verdictHeading: "Verdict",
  whyHeading: "Why",
  screenshotTextHeading: "Text we read from your screenshot",
  switchTo: "हिन्दी",
  verdictLabel: {
    SAFE: "Safe",
    CAUTION: "Caution",
    HIGH_RISK: "High Risk",
    COULD_NOT_VERIFY: "Could Not Verify",
  },
  verdictFraming: {
    SAFE: "No risk signals found. This does not guarantee safety — stay alert.",
    CAUTION: "Some warning signs. Verify independently before you act.",
    HIGH_RISK: "Strong warning signs. We recommend you do not pay or share any details.",
    COULD_NOT_VERIFY: "We couldn't verify this. Absence of a warning is not proof it's safe.",
  },
  disclaimerAlways:
    "This is decision-support, not a guarantee. We are not a law firm. When in doubt, do not pay or share personal or financial details.",
  disclaimerNoFlag: "No warning sign is not the same as safe — absence of a flag is not a guarantee.",
  playbookHeading: "What to do now",
  branchQuestion: "Have you already paid or lost money?",
  branchYes: "Yes, I already paid",
  branchNo: "No, not yet",
  sourceLabel: "Source",
  lastVerifiedLabel: "Last verified",
  goldenHourBanner:
    "Act now. The first hours decide whether your money can still be frozen.",
  reviewNote: "Official guidance — verify on the linked government sites. Pending final legal review.",
};

const hi: Strings = {
  appTitle: "स्कैमचेक इंडिया",
  tagline: "कोई संदिग्ध संदेश, लिंक या स्क्रीनशॉट पेस्ट करें। हम चेतावनी के संकेत बताएँगे।",
  inputPlaceholder: "संदेश, लिंक, UPI आईडी या नौकरी का ऑफ़र यहाँ पेस्ट करें…",
  uploadScreenshot: "स्क्रीनशॉट अपलोड करें",
  changeScreenshot: "स्क्रीनशॉट बदलें",
  remove: "हटाएँ",
  checkIt: "जाँच करें",
  checking: "जाँच हो रही है…",
  emptyError: "पहले कोई संदेश या लिंक पेस्ट करें, या स्क्रीनशॉट अपलोड करें।",
  verdictHeading: "नतीजा",
  whyHeading: "कारण",
  screenshotTextHeading: "आपके स्क्रीनशॉट से पढ़ा गया टेक्स्ट",
  switchTo: "English",
  verdictLabel: {
    SAFE: "सुरक्षित",
    CAUTION: "सावधान",
    HIGH_RISK: "अत्यधिक जोखिम",
    COULD_NOT_VERIFY: "पुष्टि नहीं हो सकी",
  },
  verdictFraming: {
    SAFE: "कोई जोखिम संकेत नहीं मिला। यह सुरक्षा की गारंटी नहीं है — सतर्क रहें।",
    CAUTION: "कुछ चेतावनी संकेत हैं। कुछ भी करने से पहले स्वतंत्र रूप से पुष्टि करें।",
    HIGH_RISK: "मज़बूत चेतावनी संकेत। हमारी सलाह है कि भुगतान न करें और कोई जानकारी साझा न करें।",
    COULD_NOT_VERIFY: "हम इसकी पुष्टि नहीं कर सके। संकेत न मिलना सुरक्षित होने का प्रमाण नहीं है।",
  },
  disclaimerAlways:
    "यह निर्णय लेने में मदद के लिए है, कोई गारंटी नहीं। हम कोई लॉ फ़र्म नहीं हैं। संदेह होने पर भुगतान न करें और निजी या वित्तीय जानकारी साझा न करें।",
  disclaimerNoFlag:
    "कोई चेतावनी संकेत न होना 'सुरक्षित' होने के समान नहीं है — संकेत का अभाव कोई गारंटी नहीं है।",
  playbookHeading: "अब क्या करें",
  branchQuestion: "क्या आप पहले ही भुगतान कर चुके हैं या पैसे गँवा चुके हैं?",
  branchYes: "हाँ, मैं भुगतान कर चुका/चुकी हूँ",
  branchNo: "नहीं, अभी नहीं",
  sourceLabel: "स्रोत",
  lastVerifiedLabel: "अंतिम बार सत्यापित",
  goldenHourBanner: "अभी कार्रवाई करें। पहले कुछ घंटे तय करते हैं कि आपका पैसा अब भी रोका जा सकता है या नहीं।",
  reviewNote: "आधिकारिक मार्गदर्शन — दिए गए सरकारी लिंक पर पुष्टि करें। अंतिम कानूनी समीक्षा बाकी है।",
};

export const STRINGS: Record<Locale, Strings> = { en, hi };

export function getStrings(locale: Locale): Strings {
  return STRINGS[locale] ?? en;
}
