import React from 'react'
import { Body, Button, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props { name?: string; daysLeft?: number }

const TrialEnding = ({ name, daysLeft = 2 }: Props) => (
  <Html lang="fr" dir="ltr">
    <Head />
    <Preview>Votre essai ScreenFlow se termine bientôt</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>{name ? `Bonjour ${name},` : 'Bonjour,'}</Heading>
        <Text style={text}>
          Votre essai gratuit de ScreenFlow se termine dans {daysLeft} jours.
        </Text>
        <Text style={text}>
          Choisissez dès maintenant un forfait pour que vos écrans continuent de diffuser
          sans interruption.
        </Text>
        <Button style={button} href="https://screenflow.live/subscription">Choisir mon forfait</Button>
        <Text style={footer}>Une question ? Répondez-nous sur WhatsApp au +212 661 292 913.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: TrialEnding,
  subject: 'Votre essai ScreenFlow se termine bientôt',
  displayName: 'Essai — J+12 (fin proche)',
  previewData: { name: 'Karim', daysLeft: 2 },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '20px 25px' }
const h1 = { fontSize: '22px', fontWeight: 'bold' as const, color: '#202124', margin: '0 0 20px' }
const text = { fontSize: '14px', color: '#3c4043', lineHeight: '1.5', margin: '0 0 20px' }
const button = { backgroundColor: '#1a73e8', color: '#ffffff', fontSize: '14px', borderRadius: '8px', padding: '12px 20px', textDecoration: 'none' }
const footer = { fontSize: '12px', color: '#80868b', margin: '30px 0 0' }
