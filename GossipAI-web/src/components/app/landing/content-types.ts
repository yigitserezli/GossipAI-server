export const LANDING_LANGUAGES = [
  "tr",
  "en",
  "de",
  "fr",
  "es",
  "it",
] as const;

export type LandingLanguage = (typeof LANDING_LANGUAGES)[number];

export const LANDING_LANGUAGE_LABELS: Record<LandingLanguage, string> = {
  tr: "Türkçe",
  en: "English",
  de: "Deutsch",
  fr: "Français",
  es: "Español",
  it: "Italiano",
};

export type LocalizedItem = {
  title: string;
  text: string;
};

export type HowStep = {
  step: string;
  title: string;
  desc: string;
};

export type LandingCopy = {
  features: string;
  plans: string;
  howItWorks: string;
  support: string;
  download: string;
  appStoreEyebrow: string;
  playStoreEyebrow: string;
  trustItems: LocalizedItem[];
  featureTag: string;
  featureHeading: string;
  heroBadge: string;
  heroLead: string;
  heroHighlight: string;
  heroDescription: string;
  featureCards: Array<{ title: string; desc: string }>;
  featuresRealmHeadingLine1: string;
  featuresRealmHeadingLine2: string;
  featuresRealmHeadingLine3: string;
  featuresRealmDescription: string;
  featuresRealmPersonalTitle: string;
  featuresRealmPersonalDescription: string;
  featuresRealmProfessionalTitle: string;
  featuresRealmProfessionalDescription: string;
  valueTag: string;
  valueHeading: string;
  valueDescription: string;
  valueBullets: string[];
  missionTag: string;
  missionHeading: string;
  missionDescription: string;
  missionCta: string;
  howTag: string;
  howHeading: string;
  howSteps: HowStep[];
  plansTag: string;
  plansHeading: string;
  plansSubheading: string;
  basicLabel: string;
  premiumLabel: string;
  basicCoreFeature: string;
  premiumCoreFeature: string;
  dailyPromptLabel: string;
  standardResponseFeature: string;
  platformFeature: string;
  premiumReasoningFeature: string;
  premiumPriorityFeature: string;
  premiumWorkflowFeature: string;
  usdPerMonth: string;
  basicBlurb: string;
  premiumBlurb: string;
  ctaHeading: string;
  ctaDescription: string;
  ctaBullets: string[];
  footerPrivacy: string;
  footerTerms: string;
  footerCookies: string;
  footerRefund: string;
  footerRights: string;
  /** The site-wide cookie and storage notice. */
  cookieNotice: {
    region: string;
    title: string;
    body: string;
    accept: string;
    close: string;
  };
  /** The illustrative exchange in the hero's chat preview. */
  /** The hero phone's scene: a persona is set up, then the chat starts. */
  phone: {
    avatar: "vera" | "dante";
    newPersona: string;
    createTitle: string;
    nameLabel: string;
    relationshipLabel: string;
    relationships: [string, string, string, string];
    situationTitle: string;
    situationLabel: string;
    situation: string;
    styleLabel: string;
    style: string;
    continue: string;
    preparing: string;
    checks: [string, string, string];
    pause: string;
    play: string;
  };
  demo: {
    caption: string;
    name: string;
    user: string;
    read: string;
    draft: string;
    after: string;
    composer: string;
  };
};
