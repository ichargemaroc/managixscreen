/**
 * Coordonnées bancaires communiquées aux clients pour le règlement par virement
 * (relevé d'identité bancaire de SOCIETE GK FOOD, Banque Populaire RABAT-KENITRA).
 * Aucune donnée de carte ni d'accès : uniquement les éléments publics d'un virement.
 */
export const BANK_DETAILS = {
  holder: "SOCIETE GK FOOD",
  bank: "Banque Populaire – RABAT-KENITRA",
  agency: "Agence ABI RAQRAQ",
  address: "BD. A. RAQRAQ-J, Rabat",
  bankCode: "181",
  cityCode: "810",
  account: "2121180949220008",
  ribKey: "61",
  swift: "BCPOMAMC",
} as const;

/** RIB marocain complet : code banque + code ville + numéro de compte + clé. */
export function ribLine(bank: typeof BANK_DETAILS = BANK_DETAILS): string {
  return `${bank.bankCode} ${bank.cityCode} ${bank.account} ${bank.ribKey}`;
}
