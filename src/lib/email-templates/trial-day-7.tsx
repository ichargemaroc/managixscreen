import React from 'react'
import { Body, Button, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props { name?: string; daysLeft?: number }

const TrialDay7 = ({ name, daysLeft = 7 }: Props) => (
  <Html lang="fr" dir="ltr">
    <Head />
    <Preview>Votre essai ScreenFlow : déjà une semaine</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>{name ? `Bonjour ${name},` : 'Bonjour,'}</Heading>
        <Text style={text}>
          Votre essai gratuit de ScreenFlow est à mi-parcours : il vous reste {daysLeft} jours.
        </Text>
        <Text style={text}>
          Pour en profiter pleinement : jumelez vos TV avec le code à 6 chiffres, importez vos médias puis
          assignez une playlist à vos écrans.
        </Text>
        <Button style={button} href="https://screenflow.live/installation">Voir le guide d’installation</Button>
        <Text style={footer}>Une question ? Répondez-nous sur WhatsApp au +212 661 292 913.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: TrialDay7,
  subject: 'Votre essai ScreenFlow : déjà une semaine',
  displayName: 'Essai — J+7',
  previewData: { name: 'Karim', daysLeft: 7 },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '20px 25px' }
const h1 = { fontSize: '22px', fontWeight: 'bold' as const, color: '#202124', margin: '0 0 20px' }
const text = { fontSize: '14px', color: '#3c4043', lineHeight: '1.5', margin: '0 0 20px' }
const button = { backgroundColor: '#1a73e8', color: '#ffffff', fontSize: '14px', borderRadius: '8px', padding: '12px 20px', textDecoration: 'none' }
const footer = { fontSize: '12px', color: '#80868b', margin: '30px 0 0' }
