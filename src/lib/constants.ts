// StuVity — global constants & brand config.

export const APP_NAME = "StuVity";
export const APP_TAGLINE = "Study With Velocity";
export const APP_EMAIL = "stuvity.01@gmail.com";
export const TELEGRAM_URL = "https://t.me/stuvityofficial";
export const TELEGRAM_HANDLE = "@stuvityofficial";
export const STUVITY_BOOKS_URL = "https://t.me/stuvitybooks";
export const STUVITY_BOOKS_HANDLE = "@stuvitybooks";

// External entertainment destinations (Chillama)
export const MOVIES_URL = "https://net77.cc/home";
export const ANIME_URL = "https://hianime.at/home";

export const CLASSES = [8, 9, 10, 11, 12] as const;

export const STREAMS = ["Science", "Commerce", "Humanities/Arts"] as const;

export const PREFERRED_LANGUAGES = [
  { value: "en", label: "English" },
  { value: "hi", label: "हिन्दी (Hindi)" },
] as const;

export const SUBJECTS_BY_CLASS: Record<string, string[]> = {
  core: ["Mathematics", "Science", "English", "Hindi", "Social Science"],
  Science: ["Physics", "Chemistry", "Biology", "Mathematics", "English"],
  Commerce: ["Accountancy", "Business Studies", "Economics", "Mathematics", "English"],
  "Humanities/Arts": ["History", "Geography", "Political Science", "Economics", "English"],
};

export const RESOURCE_TYPES = [
  "notes",
  "summary",
  "material",
  "revision",
  "worksheet",
  "sample_paper",
  "questions",
  "document",
] as const;

export const RESOURCE_TYPE_LABELS: Record<string, string> = {
  notes: "Notes",
  summary: "Chapter Summary",
  material: "Study Material",
  revision: "Revision Material",
  worksheet: "Practice Worksheet",
  sample_paper: "Sample Paper",
  questions: "Important Questions",
  document: "Document",
};

export const LEARNING_MODES = [
  { value: "easy", label: "Easy Explanation", icon: "sparkles" },
  { value: "detailed", label: "Detailed Learning", icon: "book" },
  { value: "exam", label: "Exam Preparation", icon: "target" },
  { value: "revision", label: "Quick Revision", icon: "zap" },
  { value: "practice", label: "Practice", icon: "clipboard" },
] as const;

export const PLANS = [
  {
    id: "free",
    name: "Free",
    monthly: 0,
    yearly: 0,
    tagline: "For getting started",
    features: [
      "Gyani Baba AI tutor (limited)",
      "Study planner",
      "Library basics",
      "Chillama access",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    monthly: 49,
    yearly: 599,
    tagline: "For serious students",
    features: [
      "Unlimited Gyani Baba AI",
      "All 5 learning modes",
      "Full library + downloads",
      "Advanced planner & analytics",
      "Priority support",
    ],
  },
] as const;

export const SUPPORT_CATEGORIES = [
  "General Inquiry",
  "Technical Support",
  "Complaint",
  "Subscription Inquiry",
  "Feedback",
  "Report Inappropriate Content",
  "Security Concern",
] as const;

export const ROUTES = {
  login: "/login",
  register: "/register",
  forgot: "/forgot-password",
  onboarding: "/onboarding",
  home: "/home",
  gyani: "/gyani-baba",
  pandit: "/punctual-pandit",
  library: "/padhaku-corner",
  downloads: "/padhaku-corner/downloads",
  chillama: "/chillama",
  pricing: "/pricing",
  profile: "/profile",
  settings: "/settings",
  support: "/support",
  contact: "/contact",
  privacy: "/privacy",
  terms: "/terms",
  admin: "/admin",
} as const;

export const MAIN_NAV = [
  { href: ROUTES.home, label: "Home", icon: "home" },
  { href: ROUTES.gyani, label: "Gyani Baba", icon: "bot" },
  { href: ROUTES.pandit, label: "Punctual Pandit", icon: "calendar" },
  { href: ROUTES.library, label: "Padhaku Corner", icon: "library" },
  { href: ROUTES.chillama, label: "Chillama", icon: "gamepad" },
  { href: ROUTES.pricing, label: "Pricing", icon: "tag" },
] as const;
