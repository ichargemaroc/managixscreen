/**
 * Identité légale de l'éditeur de ScreenFlow.
 * Source : bulletin IF, registre du commerce et statuts de GK FOOD.
 */
export const LEGAL_IDENTITY = {
  name: "GK FOOD SARL AU",
  form: "SARL à associé unique au capital de 100 000,00 MAD, immatriculée au Tribunal de commerce de Rabat",
  address: "Imm. 43, Appt 26, Rue Aguelmane Sidi Ali, Agdal, Rabat, Maroc",
  rc: "181944 (Rabat)",
  if: "66041946",
  ice: "003513324000044",
  email: "karim.gharbi@me.com",
  phone: "+212 661 292 913",
  director: "KARIM Gharbi",
  taxProfessional: "25743884",
  site: "https://screenflow.live",
} as const;

export const LEGAL_CONTACT = {
  email: LEGAL_IDENTITY.email,
  phone: LEGAL_IDENTITY.phone,
  whatsapp: "+212 661 292 913",
} as const;
