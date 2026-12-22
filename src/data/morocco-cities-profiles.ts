import { MoroccoCityFaq, MoroccoCityProfile } from "./morocco-cities/types";
import { CASABLANCA_SETTAT_1 } from "./morocco-cities/casablanca-settat-1";
import { CASABLANCA_SETTAT_2 } from "./morocco-cities/casablanca-settat-2";
import { RABAT_SALE_KENITRA } from "./morocco-cities/rabat-sale-kenitra";
import { TANGER_TETOUAN_NORD } from "./morocco-cities/tanger-tetouan-nord";
import { MARRAKECH_CENTRE } from "./morocco-cities/marrakech-centre";
import { SOUSS_SUD } from "./morocco-cities/souss-sud";
import { FES_MEKNES_ORIENTAL } from "./morocco-cities/fes-meknes-oriental";

export type { MoroccoCityFaq, MoroccoCityProfile };

export const MOROCCO_CITIES_PROFILES: Record<string, MoroccoCityProfile> = {
    ...CASABLANCA_SETTAT_1,
    ...CASABLANCA_SETTAT_2,
    ...RABAT_SALE_KENITRA,
    ...TANGER_TETOUAN_NORD,
    ...MARRAKECH_CENTRE,
    ...SOUSS_SUD,
    ...FES_MEKNES_ORIENTAL,
};

export function getMoroccoCityProfile(slug: string): MoroccoCityProfile | null {
    return MOROCCO_CITIES_PROFILES[slug] || null;
}
