import React from 'react';
import {
  formatE164Phone,
  GainableCountryCode,
  normalizeCountryIso,
  resolveAbsoluteImageUrl,
  resolveGainableBrand,
} from '@/lib/seo-directory';

export interface JsonLdProps {
  data: Record<string, any>;
}

export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export interface OrganizationJsonLdProps {
  country?: GainableCountryCode;
  host?: string;
}

export function OrganizationJsonLd({ country, host }: OrganizationJsonLdProps = {}) {
  const brand = resolveGainableBrand(host, country);

  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${brand.baseUrl}/#organization`,
    name: brand.siteName,
    alternateName: [
      'Gainable.fr',
      'Gainable.ma',
      'DuctedExpert',
      'Gainable Pro',
    ],
    url: brand.baseUrl,
    logo: `${brand.baseUrl}/assets/logo-share.png`,
    description:
      "Annuaire officiel et plateforme internationale de mise en relation d'experts certifiés en climatisation gainable, pompes à chaleur réversibles, bureaux d'études CVC et diagnostiqueurs.",
    knowsAbout: [
      'Climatisation gainable invisible',
      'Pompe à chaleur réversible air-air & air-eau',
      'VRV / DRV & systèmes multizones',
      'Génie climatique & Audit énergétique',
      'Études thermiques & Diagnostic de performance énergétique',
    ],
    areaServed: [
      { '@type': 'Country', name: 'France', identifier: 'FR' },
      { '@type': 'Country', name: 'Suisse', identifier: 'CH' },
      { '@type': 'Country', name: 'Belgique', identifier: 'BE' },
      { '@type': 'Country', name: 'Maroc', identifier: 'MA' },
    ],
    address: {
      '@type': 'PostalAddress',
      addressCountry: brand.country,
    },
    sameAs: [
      'https://www.gainable.fr',
      'https://www.gainable.ma',
      'https://www.ductedexpert.com',
      'https://www.youtube.com/@gainablefr',
      'https://www.linkedin.com/company/gainable-fr',
    ],
  };

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${brand.baseUrl}/#website`,
    name: brand.siteName,
    url: brand.baseUrl,
    publisher: {
      '@id': `${brand.baseUrl}/#organization`,
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${brand.baseUrl}/?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <>
      <JsonLd data={organizationSchema} />
      <JsonLd data={websiteSchema} />
    </>
  );
}

export interface ItemListJsonLdItem {
  name: string;
  slug: string;
  city?: string;
  postalCode?: string;
  streetAddress?: string;
  country?: string;
  image?: string;
  telephone?: string | null;
  lat?: number | null;
  lng?: number | null;
  expertTypes?: string[];
  isLabeled?: boolean;
  certifications?: string[];
  ratingValue?: number | null;
  reviewCount?: number | null;
  openingHours?: Array<Record<string, any>> | null;
}

export interface ItemListJsonLdProps {
  name: string;
  description: string;
  baseUrl?: string;
  defaultCountry?: GainableCountryCode;
  items: ItemListJsonLdItem[];
}

function resolveBusinessSchemaType(expertTypes?: string[]): string {
  const types = (expertTypes || []).map((t) => t.toLowerCase());
  if (
    types.some(
      (t) =>
        t.includes('bureau') ||
        t.includes('etude') ||
        t.includes('diag') ||
        t.includes('dpe')
    )
  ) {
    return 'ProfessionalService';
  }
  return 'HVACBusiness';
}

/**
 * Clean, truthful ItemList JSON-LD for verified professionals.
 * Emits accurate @type per trade and never fabricates ratings, reviews, awards, or opening hours.
 */
export function ItemListJsonLd({
  name,
  description,
  baseUrl,
  defaultCountry = 'FR',
  items,
}: ItemListJsonLdProps) {
  if (!items || items.length === 0) return null;

  const brand = resolveGainableBrand(baseUrl, defaultCountry);
  const resolvedBaseUrl = (baseUrl || brand.baseUrl).replace(/\/$/, '');

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    description,
    numberOfItems: items.length,
    itemListOrder: 'https://schema.org/ItemListOrderDescending',
    itemListElement: items.map((item, index) => {
      const countryIso = normalizeCountryIso(item.country, brand.country);
      const profileUrl = `${resolvedBaseUrl}/pro/${item.slug}`;
      const schemaType = resolveBusinessSchemaType(item.expertTypes);
      const imageUrl = resolveAbsoluteImageUrl(item.image, resolvedBaseUrl);
      const formattedPhone = formatE164Phone(item.telephone, countryIso);
      const hasValidCoords =
        typeof item.lat === 'number' &&
        typeof item.lng === 'number' &&
        (item.lat !== 0 || item.lng !== 0);

      const address: Record<string, any> = {
        '@type': 'PostalAddress',
        addressCountry: countryIso,
      };
      if (item.streetAddress) address.streetAddress = item.streetAddress;
      if (item.city) address.addressLocality = item.city;
      if (item.postalCode) address.postalCode = item.postalCode;

      const businessItem: Record<string, any> = {
        '@type': schemaType,
        '@id': `${profileUrl}#business`,
        name: item.name,
        url: profileUrl,
        image: [imageUrl],
        address,
      };

      if (formattedPhone) {
        businessItem.telephone = formattedPhone;
      }

      if (hasValidCoords) {
        businessItem.geo = {
          '@type': 'GeoCoordinates',
          latitude: item.lat,
          longitude: item.lng,
        };
      }

      if (item.openingHours && item.openingHours.length > 0) {
        businessItem.openingHoursSpecification = item.openingHours;
      }

      const realCertifications = (item.certifications || []).filter(Boolean);
      if (realCertifications.length > 0) {
        businessItem.award = realCertifications;
      }

      if (
        typeof item.reviewCount === 'number' &&
        item.reviewCount > 0 &&
        typeof item.ratingValue === 'number' &&
        item.ratingValue > 0
      ) {
        businessItem.aggregateRating = {
          '@type': 'AggregateRating',
          ratingValue: item.ratingValue.toFixed(1),
          reviewCount: String(item.reviewCount),
          bestRating: '5',
          worstRating: '1',
        };
      }

      return {
        '@type': 'ListItem',
        position: index + 1,
        item: businessItem,
      };
    }),
  };

  return <JsonLd data={schema} />;
}

export interface ArticleJsonLdProps {
  title: string;
  description: string;
  url: string;
  datePublished?: string;
  dateModified?: string;
  authorName: string;
  imageUrl?: string;
  city?: string;
}

export function ArticleJsonLd({
  title,
  description,
  url,
  datePublished,
  dateModified,
  authorName,
  imageUrl,
  city,
}: ArticleJsonLdProps) {
  const cleanDesc = (description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const schema: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    headline: title,
    description: cleanDesc,
    author: {
      '@type': 'Organization',
      name: authorName,
      url: 'https://www.gainable.fr',
    },
    publisher: {
      '@type': 'Organization',
      name: 'Gainable.fr',
      logo: {
        '@type': 'ImageObject',
        url: 'https://www.gainable.fr/assets/logo-share.png',
      },
    },
  };

  if (datePublished) schema.datePublished = datePublished;
  if (dateModified) schema.dateModified = dateModified;
  if (city) schema.contentLocation = { '@type': 'Place', name: city };

  if (imageUrl) {
    schema.image = {
      '@type': 'ImageObject',
      url: imageUrl,
      caption: `${title}${city ? ' — ' + city : ''}`,
    };
  }

  return <JsonLd data={schema} />;
}
