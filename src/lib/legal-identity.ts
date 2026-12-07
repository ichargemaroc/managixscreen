/**
 * Identité légale de l'éditeur de ScreenFlow.
 * Les valeurs entre crochets sont en attente de confirmation par le responsable légal.
 */
export const LEGAL_IDENTITY = {
  name: "[Raison sociale à confirmer]",
  form: "[Forme juridique, capital social et ville d'immatriculation]",
  address: "[Adresse du siège social, Maroc]",
  rc: "[Numéro RC]",
  if: "[Numéro IF]",
  ice: "[Numéro ICE]",
  email: "karim.gharbi@me.com",
  phone: "+212 661 292 913",
  director: "KARIM Gharbi",
  site: "https://screenflow.live",
} as const;

export const LEGAL_CONTACT = {
  email: LEGAL_IDENTITY.email,
  phone: LEGAL_IDENTITY.phone,
  whatsapp: "+212 661 292 913",
} as const;
