import { NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/rate-limit';

// GET: Verify SIRET via Government Open API
export async function GET(request: Request) {
    const limit = checkRateLimit(request, 'public-siret', 30, 60 * 1000);
    if (!limit.allowed) {
        return NextResponse.json({ error: 'Trop de recherches. Veuillez patienter.' }, { status: 429 });
    }

    const { searchParams } = new URL(request.url);
    const rawSiret = searchParams.get('siret') || '';
    const siret = rawSiret.replace(/[^0-9A-Za-z\s-]/g, '').trim().slice(0, 30);

    if (!siret || siret.length < 9) {
        return NextResponse.json({ error: 'SIRET/SIREN invalide' }, { status: 400 });
    }

    try {
        // Use the official, free, open French Government API
        let response;
        let retries = 3;
        
        while (retries > 0) {
            try {
                response = await fetch(`https://recherche-entreprises.api.gouv.fr/search?q=${encodeURIComponent(siret)}&limit=1`, { cache: 'no-store' });
                if (response.ok) break; // Success!
            } catch (e) {
                console.error("Fetch failed (network error):", e);
            }
            
            retries--;
            if (retries > 0) {
                await new Promise(resolve => setTimeout(resolve, 1000)); // wait 1s before next try
            }
        }

        if (!response || !response.ok) {
            return NextResponse.json({ error: 'Erreur API Gouvernementale' }, { status: response?.status || 500 });
        }

        const data = await response.json();

        if (data.results && data.results.length > 0) {
            const company = data.results[0];
            const siege = company.siege;

            return NextResponse.json({
                nom: company.nom_complet || company.nom_raison_sociale,
                adresse: `${siege.numero_voie || ''} ${siege.type_voie || ''} ${siege.libelle_voie || ''}`.trim(),
                code_postal: siege.code_postal,
                ville: siege.libelle_commune,
                naf: company.activite_principale, // e.g., "43.22B"
                activite: company.libelle_activite_principale
            });
        } else {
            return NextResponse.json({ error: 'Entreprise non trouvée' }, { status: 404 });
        }

    } catch (error) {
        console.error("SIRET API Error:", error);
        return NextResponse.json({ error: 'Erreur serveur lors de la vérification' }, { status: 500 });
    }
}
