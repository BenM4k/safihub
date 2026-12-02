/**
 * Minimal static error copy for `src/app/global-error.tsx`.
 * Keeping this isolated avoids bundling all 3 full `messages/{fr,en,sw}.json`
 * files (~400KB+) into the root client bundle when `global-error.tsx` is compiled.
 *
 * Parity with `messages/{fr,en,sw}.json#errors` is verified in unit tests.
 */
export interface GlobalErrorStrings {
  technicalInterruption: string;
  criticalErrorDesc: string;
  referenceCode: string;
  retry: string;
  backHome: string;
}

export const GLOBAL_ERROR_MESSAGES: Record<"fr" | "en" | "sw", GlobalErrorStrings> = {
  fr: {
    technicalInterruption: "Interruption technique inattendue",
    criticalErrorDesc:
      "Une erreur critique est survenue dans l'application. Vos commandes en cours et vos données de compte restent parfaitement sécurisées.",
    referenceCode: "Code référence",
    retry: "Réessayer",
    backHome: "Retour à l'accueil",
  },
  en: {
    technicalInterruption: "Unexpected Technical Interruption",
    criticalErrorDesc:
      "A critical error occurred in the application. Your active orders and account data remain completely secure.",
    referenceCode: "Reference code",
    retry: "Try Again",
    backHome: "Back to Home",
  },
  sw: {
    technicalInterruption: "Kukatizwa kwa Huduma ya Kiufundi",
    criticalErrorDesc:
      "Hitilafu kubwa imetokea katika programu. Maagizo yako yanayoendelea na taarifa za akaunti yako ziko salama kabisa.",
    referenceCode: "Msimbo wa kumbukumbu",
    retry: "Jaribu Tena",
    backHome: "Rudi Ukurasa wa Kwanza",
  },
};
