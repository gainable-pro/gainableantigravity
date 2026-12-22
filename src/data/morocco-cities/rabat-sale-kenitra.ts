import { MoroccoCityProfile } from "./types";
import { RABAT_SALE_KENITRA_1 } from "./rabat-sale-kenitra-1";
import { RABAT_SALE_KENITRA_2 } from "./rabat-sale-kenitra-2";

export const RABAT_SALE_KENITRA: Record<string, MoroccoCityProfile> = {
    ...RABAT_SALE_KENITRA_1,
    ...RABAT_SALE_KENITRA_2,
};
