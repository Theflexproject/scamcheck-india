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
  report: ReportStrings;
  account: AccountStrings;
  dpdp: DpdpStrings;
}

export interface DpdpStrings {
  consentTitle: string;
  consentIntro: string;
  consentAccept: string;
  consentDecline: string;
  consentMore: string;
  privacyTitle: string;
  privacyLawyerNote: string;
  whatWeCollect: string;
  forWhat: string;
  yourRights: string;
  grievanceTitle: string;
  grievanceIntro: string;
  officerLabel: string;
  responseWindow: string;
  dpbiNote: string;
  nameLabel: string;
  emailLabel: string;
  messageLabel: string;
  grievanceSubmit: string;
  grievanceThanks: string;
  rightsTitle: string;
  rightsView: string;
  rightsCorrect: string;
  rightsErase: string;
  rightsEraseConfirm: string;
  displayNameLabel: string;
  save: string;
  saved: string;
  erased: string;
  back: string;
}

export interface AccountStrings {
  heading: string;
  signedOutIntro: string;
  emailPlaceholder: string;
  sendLink: string;
  sending: string;
  checkEmail: string;
  signedInAs: string;
  signOut: string;
  tierFree: string;
  tierPaid: string;
  credits: string;
  passUntil: string;
  buyDeepCheck: string;
  buyMonthly: string;
  processing: string;
  paymentSuccess: string;
  paymentFailed: string;
  testModeNote: string;
}

export interface ReportStrings {
  heading: string;
  intro: string;
  typeLabel: string;
  typeNumber: string;
  typeUpi: string;
  typeUrl: string;
  valuePlaceholder: string;
  notePlaceholder: string;
  submit: string;
  submitting: string;
  thanks: string;
  alreadyReported: string;
  error: string;
  rateLimited: string;
  noShamingNote: string;
  disputeToggle: string;
  disputeReasonPlaceholder: string;
  disputeSubmit: string;
  disputeThanks: string;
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
  report: {
    heading: "Report a scam",
    intro:
      "Seen a scam number, UPI ID, or link? Report it to help protect others. Reports are private and used only to assess risk.",
    typeLabel: "What is it?",
    typeNumber: "Phone number",
    typeUpi: "UPI ID",
    typeUrl: "Website / link",
    valuePlaceholder: "Enter the number, UPI ID, or link",
    notePlaceholder: "What happened? (optional)",
    submit: "Submit report",
    submitting: "Submitting…",
    thanks: "Thank you. Your report has been recorded.",
    alreadyReported: "You've already reported this — thank you.",
    error: "Could not submit. Please try again.",
    rateLimited: "Too many reports right now. Please try again later.",
    noShamingNote:
      "We never publish a public list of scammers. Reports only feed our private risk checker.",
    disputeToggle: "Are you the owner disputing an entry?",
    disputeReasonPlaceholder: "Why is this not a scam? (required)",
    disputeSubmit: "Submit dispute",
    disputeThanks: "Your dispute has been recorded and will be reviewed.",
  },
  account: {
    heading: "Account",
    signedOutIntro: "Sign in to unlock deep verification (UPI, bank, and GSTIN name-match).",
    emailPlaceholder: "you@example.com",
    sendLink: "Send magic link",
    sending: "Sending…",
    checkEmail: "Check your email for the sign-in link.",
    signedInAs: "Signed in as",
    signOut: "Sign out",
    tierFree: "Free plan",
    tierPaid: "Paid — deep checks unlocked",
    credits: "Deep-check credits",
    passUntil: "Monthly pass until",
    buyDeepCheck: "Buy 1 deep check (₹49)",
    buyMonthly: "Monthly pass (₹199)",
    processing: "Processing…",
    paymentSuccess: "Payment successful — deep checks unlocked.",
    paymentFailed: "Payment could not be completed.",
    testModeNote: "Payments are in test mode.",
  },
  dpdp: {
    consentTitle: "Your privacy",
    consentIntro:
      "Before we check this, we need your consent to process what you submit. We store your raw input encrypted only briefly, then auto-delete it.",
    consentAccept: "I agree, continue",
    consentDecline: "No thanks",
    consentMore: "Read the full privacy notice",
    privacyTitle: "Privacy notice",
    privacyLawyerNote: "DRAFT — pending legal review before launch.",
    whatWeCollect: "What we collect & how long we keep it",
    forWhat: "Used for",
    yourRights: "Your rights",
    grievanceTitle: "Grievance redressal",
    grievanceIntro:
      "Have a privacy concern or a request we haven't resolved? Contact our Grievance Officer.",
    officerLabel: "Grievance Officer",
    responseWindow: "We aim to respond within",
    dpbiNote: "If unresolved, you may complain to the Data Protection Board of India (DPBI).",
    nameLabel: "Your name",
    emailLabel: "Your email",
    messageLabel: "Your concern",
    grievanceSubmit: "Submit grievance",
    grievanceThanks: "Received. We'll get back to you. Reference:",
    rightsTitle: "Your data & privacy",
    rightsView: "View my data",
    rightsCorrect: "Correct my details",
    rightsErase: "Erase my account",
    rightsEraseConfirm:
      "This permanently deletes your account and personal data. Anonymized fraud-prevention logs are kept for the legally required period. Continue?",
    displayNameLabel: "Display name",
    save: "Save",
    saved: "Saved.",
    erased: "Your account and personal data have been erased.",
    back: "Back to ScamCheck",
  },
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
  report: {
    heading: "धोखाधड़ी की रिपोर्ट करें",
    intro:
      "कोई धोखाधड़ी वाला नंबर, UPI आईडी या लिंक देखा? दूसरों की सुरक्षा में मदद के लिए रिपोर्ट करें। रिपोर्ट निजी रहती हैं और केवल जोखिम आकलन के लिए उपयोग होती हैं।",
    typeLabel: "यह क्या है?",
    typeNumber: "फ़ोन नंबर",
    typeUpi: "UPI आईडी",
    typeUrl: "वेबसाइट / लिंक",
    valuePlaceholder: "नंबर, UPI आईडी या लिंक दर्ज करें",
    notePlaceholder: "क्या हुआ? (वैकल्पिक)",
    submit: "रिपोर्ट भेजें",
    submitting: "भेजी जा रही है…",
    thanks: "धन्यवाद। आपकी रिपोर्ट दर्ज कर ली गई है।",
    alreadyReported: "आप इसे पहले ही रिपोर्ट कर चुके हैं — धन्यवाद।",
    error: "जमा नहीं हो सका। कृपया पुनः प्रयास करें।",
    rateLimited: "अभी बहुत अधिक रिपोर्ट प्राप्त हुई हैं। कृपया बाद में प्रयास करें।",
    noShamingNote:
      "हम धोखेबाज़ों की कोई सार्वजनिक सूची प्रकाशित नहीं करते। रिपोर्ट केवल हमारे निजी जोखिम परीक्षक में जाती हैं।",
    disputeToggle: "क्या आप मालिक हैं और किसी प्रविष्टि पर आपत्ति दर्ज करना चाहते हैं?",
    disputeReasonPlaceholder: "यह धोखाधड़ी क्यों नहीं है? (आवश्यक)",
    disputeSubmit: "आपत्ति भेजें",
    disputeThanks: "आपकी आपत्ति दर्ज कर ली गई है और इसकी समीक्षा की जाएगी।",
  },
  account: {
    heading: "खाता",
    signedOutIntro: "गहरी जाँच (UPI, बैंक और GSTIN नाम-मिलान) अनलॉक करने के लिए साइन इन करें।",
    emailPlaceholder: "you@example.com",
    sendLink: "मैजिक लिंक भेजें",
    sending: "भेजा जा रहा है…",
    checkEmail: "साइन-इन लिंक के लिए अपना ईमेल देखें।",
    signedInAs: "साइन इन:",
    signOut: "साइन आउट",
    tierFree: "मुफ़्त प्लान",
    tierPaid: "सशुल्क — गहरी जाँच अनलॉक",
    credits: "गहरी-जाँच क्रेडिट",
    passUntil: "मासिक पास इस तिथि तक",
    buyDeepCheck: "1 गहरी जाँच खरीदें (₹49)",
    buyMonthly: "मासिक पास (₹199)",
    processing: "प्रोसेस हो रहा है…",
    paymentSuccess: "भुगतान सफल — गहरी जाँच अनलॉक।",
    paymentFailed: "भुगतान पूरा नहीं हो सका।",
    testModeNote: "भुगतान परीक्षण मोड में हैं।",
  },
  dpdp: {
    consentTitle: "आपकी निजता",
    consentIntro:
      "जाँच से पहले, आपके द्वारा भेजी गई जानकारी को संसाधित करने के लिए हमें आपकी सहमति चाहिए। आपका मूल इनपुट केवल थोड़े समय के लिए एन्क्रिप्टेड रखा जाता है, फिर अपने-आप हट जाता है।",
    consentAccept: "मैं सहमत हूँ, जारी रखें",
    consentDecline: "नहीं, धन्यवाद",
    consentMore: "पूरी निजता सूचना पढ़ें",
    privacyTitle: "निजता सूचना",
    privacyLawyerNote: "ड्राफ़्ट — लॉन्च से पहले कानूनी समीक्षा बाकी।",
    whatWeCollect: "हम क्या एकत्र करते हैं और कितने समय तक रखते हैं",
    forWhat: "किसके लिए",
    yourRights: "आपके अधिकार",
    grievanceTitle: "शिकायत निवारण",
    grievanceIntro:
      "कोई निजता संबंधी चिंता या अनसुलझा अनुरोध है? हमारे शिकायत अधिकारी से संपर्क करें।",
    officerLabel: "शिकायत अधिकारी",
    responseWindow: "हम इतने समय में जवाब देने का प्रयास करते हैं:",
    dpbiNote: "यदि समाधान न हो, तो आप भारतीय डेटा संरक्षण बोर्ड (DPBI) से शिकायत कर सकते हैं।",
    nameLabel: "आपका नाम",
    emailLabel: "आपका ईमेल",
    messageLabel: "आपकी चिंता",
    grievanceSubmit: "शिकायत भेजें",
    grievanceThanks: "प्राप्त हुई। हम आपसे संपर्क करेंगे। संदर्भ:",
    rightsTitle: "आपका डेटा और निजता",
    rightsView: "मेरा डेटा देखें",
    rightsCorrect: "मेरा विवरण सुधारें",
    rightsErase: "मेरा खाता मिटाएँ",
    rightsEraseConfirm:
      "इससे आपका खाता और निजी डेटा स्थायी रूप से हट जाएगा। अनाम धोखाधड़ी-रोकथाम लॉग कानूनन आवश्यक अवधि तक रखे जाते हैं। जारी रखें?",
    displayNameLabel: "प्रदर्शित नाम",
    save: "सहेजें",
    saved: "सहेजा गया।",
    erased: "आपका खाता और निजी डेटा मिटा दिया गया है।",
    back: "ScamCheck पर वापस",
  },
};

export const STRINGS: Record<Locale, Strings> = { en, hi };

export function getStrings(locale: Locale): Strings {
  return STRINGS[locale] ?? en;
}
