/**
 * Response Playbook — the MAINTAINED content register.
 *
 * Every "what to do now" step shown to a user is served from this structured
 * data: bilingual text, the official source URL, a last-verified date, and an
 * owner. It is NEVER generated freehand by the model at runtime (per
 * docs/legal-and-remediation.md §D). Content distilled from
 * docs/legal-and-remediation.md §A.
 *
 * ⚠️ Maintenance: procedures, numbers, and URLs change. Re-verify each step
 * against its official source on the review cadence and bump `lastVerified`.
 * Dates below are provisional pending the lawyer consult (open blocker).
 */
import type { Locale } from "@/lib/i18n";

export type LocalizedText = Record<Locale, string>;

export interface PlaybookAction {
  kind: "tel" | "link";
  /** Phone number (for tel:) or absolute URL (for link). */
  value: string;
  label: LocalizedText;
}

export interface PlaybookStep {
  id: string;
  title: LocalizedText;
  body: LocalizedText;
  action?: PlaybookAction;
  source: {
    label: LocalizedText;
    url: string;
    /** ISO date the source was last checked. */
    lastVerified: string;
  };
}

export interface PlaybookBranch {
  id: "not_paid" | "already_paid";
  /** When true, the UI leads with golden-hour urgency. */
  urgent: boolean;
  note?: LocalizedText;
  steps: PlaybookStep[];
}

/** Register-level metadata. */
export const REGISTER_META = {
  owner: "Founder (pending qualified-lawyer review)",
  reviewCadenceDays: 90,
} as const;

const LAST_VERIFIED = "2026-06-21";

const NOT_PAID: PlaybookBranch = {
  id: "not_paid",
  urgent: false,
  steps: [
    {
      id: "do_not_share",
      title: {
        en: "Do not pay or share any secret",
        hi: "भुगतान या कोई गोपनीय जानकारी साझा न करें",
      },
      body: {
        en: "Do not pay, and never share an OTP, UPI PIN, or password. Do not install any screen-sharing app (such as AnyDesk or TeamViewer). Entering a UPI PIN never receives money — it only sends it.",
        hi: "भुगतान न करें, और कभी भी OTP, UPI पिन या पासवर्ड साझा न करें। कोई भी स्क्रीन-शेयरिंग ऐप (जैसे AnyDesk या TeamViewer) इंस्टॉल न करें। UPI पिन डालने से पैसे कभी प्राप्त नहीं होते — वह केवल भेजे जाते हैं।",
      },
      source: {
        label: { en: "Cybercrime.gov.in — safety tips", hi: "Cybercrime.gov.in — सुरक्षा सुझाव" },
        url: "https://www.cybercrime.gov.in",
        lastVerified: LAST_VERIFIED,
      },
    },
    {
      id: "verify_independently",
      title: {
        en: "Verify the claim independently",
        hi: "दावे की स्वतंत्र रूप से पुष्टि करें",
      },
      body: {
        en: "Contact the company, bank, or office using the official number on their real website — never a number, link, or app sent to you in the message.",
        hi: "कंपनी, बैंक या कार्यालय से उनकी असली वेबसाइट पर दिए आधिकारिक नंबर पर संपर्क करें — संदेश में भेजे गए किसी नंबर, लिंक या ऐप पर कभी नहीं।",
      },
      source: {
        label: { en: "RBI — customer awareness", hi: "RBI — ग्राहक जागरूकता" },
        url: "https://www.rbi.org.in",
        lastVerified: LAST_VERIFIED,
      },
    },
    {
      id: "report_chakshu",
      title: {
        en: "Report the suspicious message on Chakshu",
        hi: "संदिग्ध संदेश की रिपोर्ट Chakshu पर करें",
      },
      body: {
        en: "Report the suspicious call, SMS, WhatsApp, or link on the government's Sanchar Saathi → Chakshu portal. Report within a few days (and within 30 days) for priority handling.",
        hi: "संदिग्ध कॉल, SMS, WhatsApp या लिंक की रिपोर्ट सरकार के संचार साथी → Chakshu पोर्टल पर करें। प्राथमिकता के लिए कुछ दिनों के भीतर (और 30 दिनों के भीतर) रिपोर्ट करें।",
      },
      action: {
        kind: "link",
        value: "https://sancharsaathi.gov.in",
        label: { en: "Open Sanchar Saathi (Chakshu)", hi: "संचार साथी (Chakshu) खोलें" },
      },
      source: {
        label: { en: "Sanchar Saathi — Chakshu", hi: "संचार साथी — Chakshu" },
        url: "https://sancharsaathi.gov.in",
        lastVerified: LAST_VERIFIED,
      },
    },
  ],
};

const ALREADY_PAID: PlaybookBranch = {
  id: "already_paid",
  urgent: true,
  note: {
    en: "Chakshu is for suspected fraud before any money is lost. After a loss, use 1930 and the NCRP portal — not Chakshu.",
    hi: "Chakshu पैसे गँवाने से पहले संदिग्ध धोखाधड़ी के लिए है। नुकसान के बाद Chakshu नहीं — 1930 और NCRP पोर्टल का उपयोग करें।",
  },
  steps: [
    {
      id: "call_1930",
      title: {
        en: "Call 1930 now — the cyber-crime helpline",
        hi: "अभी 1930 पर कॉल करें — साइबर अपराध हेल्पलाइन",
      },
      body: {
        en: "Call immediately. The sooner you report, the better the chance your bank can freeze the money before it is moved on. Keep the transaction details ready (amount, UTR/reference number, the beneficiary account or UPI ID).",
        hi: "तुरंत कॉल करें। जितनी जल्दी रिपोर्ट करेंगे, बैंक द्वारा पैसा आगे जाने से पहले रोके जाने की संभावना उतनी ज़्यादा होगी। लेन-देन का विवरण तैयार रखें (राशि, UTR/संदर्भ संख्या, लाभार्थी खाता या UPI आईडी)।",
      },
      action: {
        kind: "tel",
        value: "1930",
        label: { en: "Call 1930", hi: "1930 पर कॉल करें" },
      },
      source: {
        label: { en: "National Cyber Crime Helpline (I4C)", hi: "राष्ट्रीय साइबर अपराध हेल्पलाइन (I4C)" },
        url: "https://www.cybercrime.gov.in",
        lastVerified: LAST_VERIFIED,
      },
    },
    {
      id: "file_ncrp",
      title: {
        en: "File a complaint on the NCRP portal",
        hi: "NCRP पोर्टल पर शिकायत दर्ज करें",
      },
      body: {
        en: "File at cybercrime.gov.in to get an NCRP Acknowledgement Number — your bank will ask for it. Note: this acknowledgement is not an FIR. Complaints are routed to police by your address.",
        hi: "cybercrime.gov.in पर शिकायत दर्ज करें और NCRP पावती संख्या प्राप्त करें — बैंक इसे माँगेगा। ध्यान दें: यह पावती FIR नहीं है। शिकायतें आपके पते के आधार पर पुलिस को भेजी जाती हैं।",
      },
      action: {
        kind: "link",
        value: "https://cybercrime.gov.in",
        label: { en: "Open cybercrime.gov.in", hi: "cybercrime.gov.in खोलें" },
      },
      source: {
        label: { en: "National Cyber Crime Reporting Portal", hi: "राष्ट्रीय साइबर अपराध रिपोर्टिंग पोर्टल" },
        url: "https://cybercrime.gov.in",
        lastVerified: LAST_VERIFIED,
      },
    },
    {
      id: "notify_bank",
      title: {
        en: "Tell your bank immediately",
        hi: "अपने बैंक को तुरंत सूचित करें",
      },
      body: {
        en: "Report the unauthorised transaction to your bank right away and ask them to block further debits. Reporting within about 3 working days can mean zero liability under RBI rules; delay can increase the amount you have to bear.",
        hi: "अनधिकृत लेन-देन की सूचना तुरंत अपने बैंक को दें और आगे के डेबिट रोकने को कहें। RBI नियमों के अनुसार लगभग 3 कार्यदिवसों के भीतर रिपोर्ट करने पर शून्य देयता हो सकती है; देरी से आपका नुकसान बढ़ सकता है।",
      },
      source: {
        label: { en: "RBI — limiting customer liability", hi: "RBI — ग्राहक देयता सीमित करना" },
        url: "https://www.rbi.org.in",
        lastVerified: LAST_VERIFIED,
      },
    },
    {
      id: "escalate_rbi",
      title: {
        en: "Still unresolved? Escalate to the RBI Ombudsman",
        hi: "अब भी हल नहीं हुआ? RBI लोकपाल को शिकायत करें",
      },
      body: {
        en: "If the bank does not resolve it, complain to the RBI under the Integrated Ombudsman Scheme through the CMS portal, or call 14448.",
        hi: "यदि बैंक समाधान न करे, तो RBI के एकीकृत लोकपाल योजना के तहत CMS पोर्टल पर शिकायत करें, या 14448 पर कॉल करें।",
      },
      action: {
        kind: "tel",
        value: "14448",
        label: { en: "Call RBI 14448", hi: "RBI 14448 पर कॉल करें" },
      },
      source: {
        label: { en: "RBI Complaint Management System (CMS)", hi: "RBI शिकायत प्रबंधन प्रणाली (CMS)" },
        url: "https://cms.rbi.org.in",
        lastVerified: LAST_VERIFIED,
      },
    },
    {
      id: "zero_fir",
      title: {
        en: "If police refuse, insist on a Zero FIR",
        hi: "यदि पुलिस मना करे, तो ज़ीरो FIR पर ज़ोर दें",
      },
      body: {
        en: "Any police station must register a Zero FIR for a cyber offence regardless of where it happened (BNSS §173). If they refuse, escalate in writing to the SP, or to a Magistrate (BNSS §175).",
        hi: "कोई भी थाना, अपराध कहीं भी हुआ हो, साइबर अपराध के लिए ज़ीरो FIR दर्ज करने को बाध्य है (BNSS धारा 173)। मना करने पर लिखित में SP को, या मजिस्ट्रेट को (BNSS धारा 175) शिकायत करें।",
      },
      source: {
        label: { en: "BNSS, 2023 (§173 / §175)", hi: "BNSS, 2023 (धारा 173 / 175)" },
        url: "https://www.indiacode.nic.in",
        lastVerified: LAST_VERIFIED,
      },
    },
  ],
};

export const PLAYBOOK: Record<PlaybookBranch["id"], PlaybookBranch> = {
  not_paid: NOT_PAID,
  already_paid: ALREADY_PAID,
};
