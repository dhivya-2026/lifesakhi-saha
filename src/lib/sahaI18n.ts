export type SahaLanguage = "en" | "ta" | "kn" | "te" | "ml";

export const SAHA_LANGUAGES: Array<{ code: SahaLanguage; name: string; native: string }> = [
  { code: "en", name: "English", native: "English" },
  { code: "ta", name: "Tamil", native: "தமிழ்" },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ" },
  { code: "te", name: "Telugu", native: "తెలుగు" },
  { code: "ml", name: "Malayalam", native: "മലയാളം" },
];

export interface SahaUiDictionary {
  greeting: string;
  welcomeSub: string;
  dashboard: string;
  assignments: string;
  attendance: string;
  availability: string;
  profile: string;
  verification: string;
  training: string;
  workHistory: string;
  earnings: string;
  notifications: string;
  safety: string;
  support: string;
  settings: string;
  checkIn: string;
  checkOut: string;
  confirmDuty: string;
}

const TRANSLATIONS: Record<SahaLanguage, SahaUiDictionary> = {
  en: {
    greeting: "Namaste",
    welcomeSub: "Your assignments, schedule, safety, and professional growth in one place.",
    dashboard: "Dashboard",
    assignments: "My Assignments",
    attendance: "Attendance & Hours",
    availability: "Availability & Schedule",
    profile: "My Profile",
    verification: "Verification & Docs",
    training: "Training & Skills",
    workHistory: "Work History",
    earnings: "Earnings & Payments",
    notifications: "Notifications",
    safety: "Safety Centre",
    support: "Help & Support",
    settings: "Settings",
    checkIn: "Check In",
    checkOut: "Check Out",
    confirmDuty: "Confirm Duty",
  },
  ta: {
    greeting: "வணக்கம்",
    welcomeSub: "உங்கள் பணிகள், நேர அட்டவணை, பாதுகாப்பு மற்றும் தொழில் வளர்ச்சி ஒரே இடத்தில்.",
    dashboard: "முகப்பு",
    assignments: "என் பணிகள்",
    attendance: "வருகை & பணி நேரம்",
    availability: "நேர அட்டவணை",
    profile: "என் சுயவிவரம்",
    verification: "சரிபார்ப்பு & ஆவணங்கள்",
    training: "பயிற்சி & திறன்கள்",
    workHistory: "பணி வரலாறு",
    earnings: "வருமானம் & கொடுப்பனவு",
    notifications: "அறிவிப்புகள்",
    safety: "பாதுகாப்பு மையம்",
    support: "உதவி & ஆதரவு",
    settings: "அமைப்புகள்",
    checkIn: "வருகை பதிவு",
    checkOut: "வெளியேறுதல்",
    confirmDuty: "பணியை உறுதி செய்",
  },
  kn: {
    greeting: "ನಮಸ್ಕಾರ",
    welcomeSub: "ನಿಮ್ಮ ಕೆಲಸ, ವೇಳಾಪಟ್ಟಿ, ಸುರಕ್ಷತೆ ಮತ್ತು ವೃತ್ತಿಪರ ಬೆಳವಣಿಗೆ ಒಂದೇ ಸ್ಥಳದಲ್ಲಿ.",
    dashboard: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
    assignments: "ನನ್ನ ಕೆಲಸಗಳು",
    attendance: "ಹಾಜರಾತಿ ಮತ್ತು ಗಂಟೆಗಳು",
    availability: "ಲಭ್ಯತೆ ಮತ್ತು ವೇಳಾಪಟ್ಟಿ",
    profile: "ನನ್ನ ಪ್ರೊಫೈಲ್",
    verification: "ಪರಿಶೀಲನೆ ಮತ್ತು ದಾಖಲೆಗಳು",
    training: "ತರಬೇತಿ ಮತ್ತು ಕೌಶಲ್ಯಗಳು",
    workHistory: "ಕೆಲಸದ ಇತಿಹಾಸ",
    earnings: "ಗಳಿಕೆ ಮತ್ತು ಪಾವತಿ",
    notifications: "ಸೂಚನೆಗಳು",
    safety: "ಸುರಕ್ಷತಾ ಕೇಂದ್ರ",
    support: "ಸಹಾಯ ಮತ್ತು ಬೆಂಬಲ",
    settings: "ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
    checkIn: "ಚೆಕ್ ಇನ್",
    checkOut: "ಚೆಕ್ ಔಟ್",
    confirmDuty: "ಕೆಲಸ ದೃಢೀಕರಿಸಿ",
  },
  te: {
    greeting: "నమస్కారం",
    welcomeSub: "మీ విధులు, షెడ్యూల్, భద్రత మరియు వృత్తిపరమైన ప్రగతి ఒకే చోట.",
    dashboard: "డ్యాష్‌బోర్డ్",
    assignments: "నా విధులు",
    attendance: "హాజరు & పని గంటలు",
    availability: "అందుబాటు & షెడ్యూల్",
    profile: "నా ప్రొఫైల్",
    verification: "ధృవీకరణ & పత్రాలు",
    training: "శిక్షణ & నైపుణ్యాలు",
    workHistory: "పని చరిత్ర",
    earnings: "ఆదాయం & చెల్లింపులు",
    notifications: "నోటిఫికేషన్‌లు",
    safety: "భద్రతా కేంద్రం",
    support: "సహాయం & మద్దతు",
    settings: "సెట్టింగ్‌లు",
    checkIn: "చెక్ ఇన్",
    checkOut: "చెక్ అవుట్",
    confirmDuty: "విధిని నిర్ధారించండి",
  },
  ml: {
    greeting: "നമസ്കാരം",
    welcomeSub: "നിങ്ങളുടെ ചുമതലകളും സമയക്രമവും സുരക്ഷയും ഒരിടത്ത്.",
    dashboard: "ഡാഷ്ബോർഡ്",
    assignments: "എന്റെ ചുമതലകൾ",
    attendance: "ഹാജർ & സമയം",
    availability: "ലഭ്യത & ഷെഡ്യൂൾ",
    profile: "പ്രൊഫൈൽ",
    verification: "പരിശോധന & രേഖകൾ",
    training: "പരിശീലനവും നൈപുണ്യവും",
    workHistory: "തൊഴിൽ ചരിത്രം",
    earnings: "വരുമാനം & പേയ്മെന്റുകൾ",
    notifications: "അറിയിപ്പുകൾ",
    safety: "സുരക്ഷാ കേന്ദ്രം",
    support: "സഹായം & പിന്തുണ",
    settings: "ക്രമീകരണങ്ങൾ",
    checkIn: "ചെക്ക് ഇൻ",
    checkOut: "ചെക്ക് ഔട്ട്",
    confirmDuty: "ചുമതല സ്ഥിരീകരിക്കുക",
  },
};

export function getSahaCopy(lang?: string | null): SahaUiDictionary {
  const code = String(lang || "en").toLowerCase().slice(0, 2) as SahaLanguage;
  return TRANSLATIONS[code] || TRANSLATIONS.en;
}
