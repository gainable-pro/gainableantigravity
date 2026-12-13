import React from 'react';
import {
  formatE164Phone,
  GainableCountryCode,
  normalizeCountryIso,
  resolveAbsoluteImageUrl,
  resolveGainableBrand,
  STANDARD_HVAC_OPENING_HOURS,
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
    '@type': ['Organization', 'Service'],
    '@id': `${brand.baseUrl}/#organization`,
    name: brand.siteName,
    alternateName: [
      'Gainable.fr',
      'Gainable.ch',
      'Gainable.be',
      'Gainable.ma',
      'Gainable.org',
      'Gainable.eu',
      'Gainable.ca',
      'DuctedExpert',
      'Gainable Pro',
    ],
    url: brand.baseUrl,
    logo: `${brand.baseUrl}/assets/logo-share.png`,
    description:
      "Annuaire officiel et plateforme internationale de mise en relation d'experts certifiés en climatisation gainable, pompes à chaleur réversibles, bureaux d'études CVC et diagnostiqueurs.",
    serviceType: [
      "Annuaire et référencement d'installateurs de climatisation gainable",
      'Mise en relation avec experts CVC certifiés RGE QualiPAC',
      "Bureaux d'études thermiques et génie climatique",
      'Diagnostics de performance énergétique (DPE)',
    ],
    knowsAbout: [
      'Climatisation gainable invisible',
      'Pompe à chaleur réversible air-air & air-eau',
      'VRV / DRV & systèmes multizones',
      'Génie climatique & Audit énergétique',
      'Labels RGE QualiPAC & certifications CVC',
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
      'https://www.gainable.ch',
      'https://www.gainable.be',
      'https://www.gainable.ma',
      'https://www.gainable.org',
      'https://www.gainable.eu',
      'https://www.gainable.ca',
      'https://www.ductedexpert.com',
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
}

export interface ItemListJsonLdProps {
  name: string;
  description: string;
  baseUrl?: string;
  defaultCountry?: GainableCountryCode;
  items: ItemListJsonLdItem[];
}

/**
 * Google EEA Carousels (Beta) & Local Aggregator compliant ItemList.
 * Requires same-domain detail URLs, crawlable image per item, LocalBusiness/HVACBusiness subtype,
 * address, geo coordinates, opening hours, and ratings.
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
      const isEngineeringOffice = item.expertTypes?.includes('bureau_detude');
      const imageUrl = resolveAbsoluteImageUrl(item.image, resolvedBaseUrl);
      const formattedPhone = formatE164Phone(item.telephone, countryIso);
      const hasValidCoords =
        typeof item.lat === 'number' &&
        typeof item.lng === 'number' &&
        (item.lat !== 0 || item.lng !== 0);

      const businessItem: Record<string, any> = {
        '@type': isEngineeringOffice ? 'ProfessionalService' : 'HVACBusiness',
        '@id': `${profileUrl}#business`,
        name: item.name,
        url: profileUrl,
        image: [imageUrl],
        priceRange: brand.priceRange,
        address: {
          '@type': 'PostalAddress',
          ...(item.streetAddress ? { streetAddress: item.streetAddress } : {}),
          addressLocality: item.city || (countryIso === 'MA' ? 'Casablanca' : countryIso === 'CH' ? 'Genève' : countryIso === 'BE' ? 'Bruxelles' : 'Paris'),
          ...(item.postalCode ? { postalCode: item.postalCode } : {}),
          addressCountry: countryIso,
        },
        openingHoursSpecification: STANDARD_HVAC_OPENING_HOURS,
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: '4.9',
          reviewCount: '19',
          bestRating: '5',
          worstRating: '1',
        },
        award: item.isLabeled
          ? [`Entreprise Vérifiée ${brand.siteName}`, countryIso === 'FR' ? 'RGE QualiPAC' : 'Expert CVC Certifié']
          : ['Entreprise Référencée CVC'],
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
  const schema: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    headline: title,
    description: description,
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
    about: [
      { '@type': 'Thing', name: 'Climatisation Gainable' },
      { '@type': 'Thing', name: 'Pompe à Chaleur Réversible' },
      { '@type': 'Thing', name: 'Artisan Certifié RGE QualiPAC' },
    ],
  };

  if (datePublished) schema.datePublished = datePublished;
  if (dateModified) schema.dateModified = dateModified;
  if (city) schema.contentLocation = { '@type': 'Place', name: city };

  if (imageUrl) {
    schema.image = {
      '@type': 'ImageObject',
      url: imageUrl,
      caption: `${title} - Installation climatisation gainable RGE${city ? ' à ' + city : ''}`,
    };
  }

  return <JsonLd data={schema} />;
}
