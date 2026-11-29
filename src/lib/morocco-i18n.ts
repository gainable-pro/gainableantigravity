export interface MoroccoTranslations {
    siteName: string;
    nav: {
        experts: string;
        climatisation: string;
        bureauEtude: string;
        verifiedExpert: string;
        whyUs: string;
        brands: string;
        careers: string;
        contact: string;
        proSpace: string;
        commercialPortal: string;
    };
    home: {
        metaTitle: string;
        metaDesc: string;
        filterLabel: string;
        showFilters: string;
        hideFilters: string;
        expertTypeFilter: string;
        hvacCompany: string;
        engineeringOffice: string;
        diagImmo: string;
        technologiesFilter: string;
        buildingTypeFilter: string;
        countryFilter: string;
        cityPlaceholder: string;
        searchBtn: string;
        nearbyExperts: string;
        loadingExperts: string;
        viewProfile: string;
        freeQuote: string;
        zeroCommission: string;
    };
    footer: {
        description: string;
        quickLinks: string;
        forPros: string;
        legal: string;
        rights: string;
    };
}

export const GAINABLE_MA_I18N: Record<'fr' | 'ar', MoroccoTranslations> = {
    fr: {
        siteName: "Gainable.ma",
        nav: {
            experts: "Nos Experts",
            climatisation: "Climatisation & Chauffage",
            bureauEtude: "Bureau d'étude",
            verifiedExpert: "Expert Vérifié",
            whyUs: "Pourquoi Gainable.ma",
            brands: "Marques",
            careers: "Recrutement",
            contact: "Contact",
            proSpace: "Espace Pro",
            commercialPortal: "Espace Commercial",
        },
        home: {
            metaTitle: "Gainable.ma | La Plateforme des Experts Climatisation & Froid au Maroc",
            metaDesc: "Trouvez les meilleurs installateurs de climatisation gainable, VRV/DRV et bureaux d'études au Maroc (Casablanca, Rabat, Marrakech, Tanger...). 0% commission.",
            filterLabel: "Filtrer les experts",
            showFilters: "Afficher les filtres",
            hideFilters: "Masquer les filtres",
            expertTypeFilter: "Type d'expert",
            hvacCompany: "Installateur CVC / Froid",
            engineeringOffice: "Bureau d'études thermiques",
            diagImmo: "Diagnostic & Audit",
            technologiesFilter: "Technologies",
            buildingTypeFilter: "Type de bâtiment",
            countryFilter: "Pays / Ville",
            cityPlaceholder: "Ville (ex: Casablanca, Marrakech, Tanger...)",
            searchBtn: "Rechercher",
            nearbyExperts: "Experts à proximité au Maroc",
            loadingExperts: "Chargement des experts certifiés...",
            viewProfile: "Voir la fiche",
            freeQuote: "Devis gratuit",
            zeroCommission: "0% Commission • Mise en relation directe",
        },
        footer: {
            description: "Gainable.ma est la première plateforme marocaine dédiée aux professionnels de la climatisation gainable, du VRV/DRV et du froid technique.",
            quickLinks: "Liens Rapides",
            forPros: "Espace Professionnel",
            legal: "Mentions Légales & RGPD",
            rights: "Tous droits réservés.",
        },
    },
    ar: {
        siteName: "Gainable.ma",
        nav: {
            experts: "خبراؤنا المعتمدون",
            climatisation: "تكييف الهواء والتدفئة",
            bureauEtude: "مكتب دراسات هندسية",
            verifiedExpert: "خبير معتمد",
            whyUs: "لماذا Gainable.ma",
            brands: "العلامات التجارية",
            careers: "التوظيف",
            contact: "اتصل بنا",
            proSpace: "المجال المهني",
            commercialPortal: "بوابة المبيعات",
        },
        home: {
            metaTitle: "Gainable.ma | منصة خبراء التكييف المركزي والمخفي في المغرب",
            metaDesc: "ابحث عن نخبة مقاولي التكييف المركزي المخفي وأنظمة VRV والمكاتب الهندسية في المغرب (الدار البيضاء، الرباط، مراكش، طنجة...). 0% عمولة.",
            filterLabel: "تصفية الخبراء",
            showFilters: "عرض الفلاتر المتقدمة",
            hideFilters: "إخفاء الفلاتر المتقدمة",
            expertTypeFilter: "نوع التخصص المهني",
            hvacCompany: "شركة مقاولات تكييف وتبريد (CVC)",
            engineeringOffice: "مكتب دراسات واستشارات هندسية",
            diagImmo: "تشخيص وتدقيق طاقي",
            technologiesFilter: "الأنظمة والتقنيات",
            buildingTypeFilter: "نوع المبنى أو المشروع",
            countryFilter: "المدينة أو الجهة",
            cityPlaceholder: "المدينة (مثال: الدار البيضاء، مراكش، طنجة، الرباط)...",
            searchBtn: "بحث عن الخبراء",
            nearbyExperts: "الخبراء المعتمدون بالمغرب",
            loadingExperts: "جاري تحميل قائمة الخبراء المعتمدين...",
            viewProfile: "عرض الملف المهني",
            freeQuote: "طلب عرض سعر مجاني",
            zeroCommission: "0% عمولة • تواصل مباشر بدون وسيط",
        },
        footer: {
            description: "Gainable.ma هي المنصة المهنية الأولى في المغرب المتخصصة في أنظمة التكييف المركزي المخفي، وأنظمة VRV/DRV، وهندسة التبريد.",
            quickLinks: "روابط سريعة",
            forPros: "فضاء المهنيين",
            legal: "الشروط القانونية والخصوصية",
            rights: "جميع الحقوق محفوظة.",
        },
    },
};
