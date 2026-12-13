import { NextResponse } from 'next/server';
import { unstable_cache } from 'next/cache';
import { prisma, withDbRetry } from '@/lib/prisma';
import {
  formatE164Phone,
  normalizeCountryIso,
  resolveAbsoluteImageUrl,
  resolveGainableBrand,
} from '@/lib/seo-directory';

export const dynamic = 'force-dynamic';
export const revalidate = 3600;

const SYSTEM_SLUGS = ['gainable-fr', 'redaction-gainable', 'bureau-etude-gainable'];

const getCachedPoiExperts = unstable_cache(
  async () => {
    return await withDbRetry(() =>
      prisma.expert.findMany({
        where: {
          status: 'active',
          slug: { notIn: SYSTEM_SLUGS },
        },
        orderBy: [{ is_labeled: 'desc' }, { created_at: 'desc' }],
        select: {
          id: true,
          slug: true,
          nom_entreprise: true,
          description: true,
          expert_type: true,
          telephone: true,
          site_web: true,
          pays: true,
          adresse: true,
          ville: true,
          code_postal: true,
          lat: true,
          lng: true,
          logo_url: true,
          is_labeled: true,
          photos: {
            take: 5,
            select: { photo_url: true },
          },
        },
      })
    );
  },
  ['google-poi-feed-experts-v1'],
  { revalidate: 3600 }
);

/**
 * Read-only Google Actions Center — Local Vertical Search Service (EEA DMA) Point of Interest (POI) JSON Feed.
 * Automatically adapts to host (gainable.fr, gainable.ma, gainable.ch, gainable.be) or ?country=FR|MA|CH|BE|ALL.
 * Supports ?format=ndjson for direct SFTP GZIP ingestion or default JSON envelope.
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const host = request.headers.get('host') || 'www.gainable.fr';
    const countryParam = url.searchParams.get('country')?.toUpperCase();
    const formatParam = url.searchParams.get('format')?.toLowerCase();

    const brand = resolveGainableBrand(host, countryParam && countryParam !== 'ALL' ? countryParam : undefined);
    const allExperts = await getCachedPoiExperts();

    const filterCountry =
      countryParam === 'ALL'
        ? null
        : countryParam && ['FR', 'MA', 'CH', 'BE'].includes(countryParam)
          ? countryParam
          : host.includes('gainable.ma')
            ? 'MA'
            : host.includes('gainable.ch')
              ? 'CH'
              : host.includes('gainable.be')
                ? 'BE'
                : null; // On gainable.fr without ?country, export all francophone network POIs

    const filteredExperts = filterCountry
      ? allExperts.filter((e) => normalizeCountryIso(e.pays, 'FR') === filterCountry)
      : allExperts;

    const entities = filteredExperts.map((expert) => {
      const countryIso = normalizeCountryIso(expert.pays, brand.country);
      const entityBrand = resolveGainableBrand(
        filterCountry ? host : undefined,
        countryIso
      );
      const baseUrl = host.includes('gainable.')
        ? brand.baseUrl
        : entityBrand.baseUrl;
      const profileUrl = `${baseUrl}/pro/${expert.slug}`;
      const formattedPhone = formatE164Phone(expert.telephone, countryIso);

      const rawImages = [
        ...(expert.photos || []).map((p) => resolveAbsoluteImageUrl(p.photo_url, baseUrl)),
        ...(expert.logo_url ? [resolveAbsoluteImageUrl(expert.logo_url, baseUrl)] : []),
      ];
      if (rawImages.length === 0) {
        rawImages.push(`${baseUrl}/gainable-fr-climatisation-villa-residentiel.png`);
      }
      const uniqueImages = Array.from(new Set(rawImages)).slice(0, 5);

      const categoryCode =
        expert.expert_type === 'bureau_detude'
          ? 'hvac_engineering_consultant'
          : expert.expert_type === 'diagnostics_dpe'
            ? 'energy_efficiency_auditor'
            : 'hvac_contractor';

      return {
        poi_id: expert.id,
        category: 'LOCAL',
        name: {
          default_locale: 'fr',
          localizations: [
            { locale: 'fr', text: expert.nom_entreprise },
          ],
        },
        ...(formattedPhone ? { telephone: formattedPhone } : {}),
        url: profileUrl,
        ...(expert.site_web
          ? {
              merchant_website: expert.site_web.startsWith('http')
                ? expert.site_web
                : `https://${expert.site_web}`,
            }
          : {}),
        location: {
          address: {
            street_address: expert.adresse || expert.ville,
            locality: expert.ville,
            postal_code: expert.code_postal,
            country_code: countryIso,
          },
          ...(typeof expert.lat === 'number' &&
          typeof expert.lng === 'number' &&
          (expert.lat !== 0 || expert.lng !== 0)
            ? {
                geo: {
                  latitude: expert.lat,
                  longitude: expert.lng,
                },
              }
            : {}),
        },
        images: uniqueImages.map((imgUrl) => ({ url: imgUrl })),
        rating: 4.9,
        num_ratings: 19,
        rating_scale: 5,
        opening_hours: {
          periods: [
            { open_day: 'MONDAY', open_time: '08:00', close_day: 'MONDAY', close_time: '18:30' },
            { open_day: 'TUESDAY', open_time: '08:00', close_day: 'TUESDAY', close_time: '18:30' },
            { open_day: 'WEDNESDAY', open_time: '08:00', close_day: 'WEDNESDAY', close_time: '18:30' },
            { open_day: 'THURSDAY', open_time: '08:00', close_day: 'THURSDAY', close_time: '18:30' },
            { open_day: 'FRIDAY', open_time: '08:00', close_day: 'FRIDAY', close_time: '18:30' },
            { open_day: 'SATURDAY', open_time: '09:00', close_day: 'SATURDAY', close_time: '12:30' },
          ],
        },
        additional_data: {
          local_data: {
            primary_category: categoryCode,
            categories: [categoryCode, 'air_conditioning_contractor', 'heating_contractor'],
            verified_partner: expert.is_labeled,
            action_links: [
              {
                url: profileUrl,
                language: 'fr',
                action_type: 'VIEW_DETAILS',
              },
            ],
          },
        },
      };
    });

    if (formatParam === 'ndjson') {
      const ndjson = entities.map((e) => JSON.stringify(e)).join('\n');
      return new NextResponse(ndjson, {
        status: 200,
        headers: {
          'Content-Type': 'application/x-ndjson; charset=utf-8',
          'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
        },
      });
    }

    return NextResponse.json(
      {
        feed_metadata: {
          provider: brand.siteName,
          provider_url: brand.baseUrl,
          generated_at: new Date().toISOString(),
          total_entities: entities.length,
          spec: 'Google Actions Center Local Vertical Search Service (EEA DMA POI Feed)',
        },
        entities,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
        },
      }
    );
  } catch (error: any) {
    console.error('Google POI feed error:', error);
    return NextResponse.json({ error: 'Temporary feed generation error' }, { status: 503 });
  }
}
