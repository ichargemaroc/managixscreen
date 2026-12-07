import React from 'react'
import { Body, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'
import { BANK_DETAILS, ribLine } from '../bank-details'

interface Props { name?: string; planName?: string; capacity?: number }

const PlanRequestConfirmation = ({ name, planName, capacity }: Props) => (
  <Html lang="fr" dir="ltr">
    <Head />
    <Preview>Demande de forfait ScreenFlow bien reçue</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>{name ? `Merci ${name} !` : 'Merci !'}</Heading>
        <Text style={text}>
          Votre demande pour le forfait <strong>{planName ?? 'choisi'}</strong>
          {capacity !== undefined ? ` (${capacity} écrans)` : ''} a bien été enregistrée.
        </Text>
        <Text style={text}>
          Nous vous contactons très vite pour convenir du règlement. Vos écrans, médias et
          playlists restent en place pendant cette étape, et rien n’est supprimé.
        </Text>
        <Heading style={h2}>Régler par virement</Heading>
        <Text style={text}><strong>Titulaire :</strong> {BANK_DETAILS.holder}</Text>
        <Text style={text}><strong>Banque :</strong> {BANK_DETAILS.bank} — {BANK_DETAILS.agency}</Text>
        <Text style={text}><strong>RIB :</strong> {ribLine()}</Text>
        <Text style={text}><strong>Code banque :</strong> {BANK_DETAILS.bankCode} · <strong>Code ville :</strong> {BANK_DETAILS.cityCode} · <strong>Compte :</strong> {BANK_DETAILS.account} · <strong>Clé :</strong> {BANK_DETAILS.ribKey}</Text>
        <Text style={text}><strong>SWIFT :</strong> {BANK_DETAILS.swift}</Text>
        <Text style={text}>
          Merci d’indiquer le nom de votre société et le forfait en référence du virement.
          Le forfait est activé dès réception.
        </Text>
        <Text style={footer}>L’équipe ScreenFlow — screenflow.live</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: PlanRequestConfirmation,
  subject: 'Votre demande de forfait est bien enregistrée',
  displayName: 'Demande de forfait — confirmation client',
  previewData: { name: 'Sara', planName: 'Pro', capacity: 5 },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '20px 25px' }
const h1 = { fontSize: '22px', fontWeight: 'bold' as const, color: '#202124', margin: '0 0 20px' }
const h2 = { fontSize: '16px', fontWeight: 'bold' as const, color: '#202124', margin: '24px 0 12px' }
const text = { fontSize: '14px', color: '#3c4043', lineHeight: '1.5', margin: '0 0 20px' }
const footer = { fontSize: '12px', color: '#80868b', margin: '30px 0 0' }
