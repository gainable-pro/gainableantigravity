import { MoroccoCityProfile } from "./types";
import { SOUSS_SUD_1 } from "./souss-sud-1";
import { SOUSS_SUD_2 } from "./souss-sud-2";

export const SOUSS_SUD: Record<string, MoroccoCityProfile> = {
    ...SOUSS_SUD_1,
    ...SOUSS_SUD_2,
};
