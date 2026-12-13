export type GainableCountryCode = 'FR' | 'MA' | 'CH' | 'BE';

export interface SiteBrandConfig {
  country: GainableCountryCode;
  siteName: string;
  baseUrl: string;
  defaultLocale: string;
  priceRange: string;
}

const BRAND_BY_COUNTRY: Record<GainableCountryCode, SiteBrandConfig> = {
  FR: {
    country: 'FR',
    siteName: 'Gainable.fr',
    baseUrl: 'https://www.gainable.fr',
    defaultLocale: 'fr-FR',
    priceRange: '€€',
  },
  MA: {
    country: 'MA',
    siteName: 'Gainable.ma',
    baseUrl: 'https://www.gainable.ma',
    defaultLocale: 'fr-MA',
    priceRange: 'MAD',
  },
  CH: {
    country: 'CH',
    siteName: 'Gainable.ch',
    baseUrl: 'https://www.gainable.ch',
    defaultLocale: 'fr-CH',
    priceRange: 'CHF',
  },
  BE: {
    country: 'BE',
    siteName: 'Gainable.be',
    baseUrl: 'https://www.gainable.be',
    defaultLocale: 'fr-BE',
    priceRange: '€€',
  },
};

export function normalizeCountryIso(raw?: string | null, fallback: string = 'FR'): string {
  if (!raw) return fallback;
  const v = raw.trim().toLowerCase();
  if (v === 'fr' || v.includes('france')) return 'FR';
  if (v === 'ma' || v.includes('maroc') || v.includes('morocco')) return 'MA';
  if (v === 'ch' || v.includes('suisse') || v.includes('switzerland') || v.includes('schweiz')) return 'CH';
  if (v === 'be' || v.includes('belgique') || v.includes('belgium') || v.includes('belgi')) return 'BE';
  if (v === 'ca' || v.includes('canada')) return 'CA';
  if (v === 'lu' || v.includes('luxembourg')) return 'LU';
  if (v === 'de' || v.includes('germany') || v.includes('deutschland') || v.includes('allemagne')) return 'DE';
  if (v === 'es' || v.includes('spain') || v.includes('espagne') || v.includes('espa')) return 'ES';
  if (v === 'it' || v.includes('italy') || v.includes('italie') || v.includes('italia')) return 'IT';
  if (v === 'fi' || v.includes('finland') || v.includes('finlande') || v.includes('suomi')) return 'FI';
  if (v === 'gb' || v === 'uk' || v.includes('united kingdom') || v.includes('royaume-uni')) return 'GB';
  if (v.length === 2) return v.toUpperCase();
  return fallback;
}

export function resolveGainableBrand(host?: string | null, fallbackCountry?: string | null): SiteBrandConfig {
  const h = (host || '').toLowerCase();
  if (h.includes('gainable.ma')) return BRAND_BY_COUNTRY.MA;
  if (h.includes('gainable.ch')) return BRAND_BY_COUNTRY.CH;
  if (h.includes('gainable.be')) return BRAND_BY_COUNTRY.BE;
  if (h.includes('gainable.fr')) return BRAND_BY_COUNTRY.FR;

  const iso = normalizeCountryIso(fallbackCountry, 'FR');
  if (iso === 'MA') return BRAND_BY_COUNTRY.MA;
  if (iso === 'CH') return BRAND_BY_COUNTRY.CH;
  if (iso === 'BE') return BRAND_BY_COUNTRY.BE;
  return BRAND_BY_COUNTRY.FR;
}

export function formatE164Phone(rawPhone?: string | null, countryIso: string = 'FR'): string | undefined {
  if (!rawPhone) return undefined;
  const cleaned = rawPhone.replace(/[^\d+]/g, '');
  if (!cleaned) return undefined;
  if (cleaned.startsWith('+')) return cleaned;
  if (cleaned.startsWith('00')) return `+${cleaned.slice(2)}`;

  const dialByCountry: Record<string, string> = {
    FR: '+33',
    CH: '+41',
    BE: '+32',
    MA: '+212',
    DE: '+49',
    ES: '+34',
    IT: '+39',
    FI: '+358',
    GB: '+44',
    LU: '+352',
  };
  const prefix = dialByCountry[countryIso] || '+33';
  if (cleaned.startsWith('0')) {
    return `${prefix}${cleaned.slice(1)}`;
  }
  return `${prefix}${cleaned}`;
}

export function resolveAbsoluteImageUrl(
  candidate?: string | null,
  baseUrl: string = 'https://www.gainable.fr',
  fallbackPath: string = '/gainable-fr-climatisation-villa-residentiel.png'
): string {
  const raw = (candidate || '').trim();
  if (!raw) return `${baseUrl}${fallbackPath}`;
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  return `${baseUrl}${raw.startsWith('/') ? '' : '/'}${raw}`;
}

export const STANDARD_HVAC_OPENING_HOURS = [
  {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    opens: '08:00',
    closes: '18:30',
  },
  {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Saturday'],
    opens: '09:00',
    closes: '12:30',
  },
];
