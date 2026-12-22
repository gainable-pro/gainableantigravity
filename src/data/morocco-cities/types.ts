export interface MoroccoCityFaq {
    question: string;
    answer: string;
}

export interface MoroccoCityProfile {
    slug: string;
    name: string;
    arabicName: string;
    region: string;
    imageHero: string;
    metaTitle: string;
    metaDesc: string;
    heroSubtitle: string;
    climateSummary: {
        zoneLabel: string;
        summerPeak: string;
        winterLow: string;
        mainConstraint: string;
    };
    stats: {
        visitorsOrBiz: string;
        energySavingTarget: string;
        keyTech: string;
    };
    historyTitle: string;
    historyParagraphs: string[];
    climateTitle: string;
    climateParagraphs: string[];
    economy2030Title: string;
    economy2030Paragraphs: string[];
    keyProjects: string[];
    maintenanceTitle: string;
    maintenanceIntro: string;
    maintenanceChecklist: string[];
    refrigerantAdvice: string;
    gainableTitle: string;
    gainableParagraphs: string[];
    faqs: MoroccoCityFaq[];
}
