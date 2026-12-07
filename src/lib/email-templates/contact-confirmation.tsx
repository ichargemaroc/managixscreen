import React from 'react'
import { Body, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props { name?: string }

const ContactConfirmation = ({ name }: Props) => (
  <Html lang="fr" dir="ltr">
    <Head />
    <Preview>Nous avons bien reçu votre message</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>{name ? `Merci ${name} !` : 'Merci !'}</Heading>
        <Text style={text}>Nous avons bien reçu votre message et vous répondrons dans les plus brefs délais.</Text>
        <Text style={footer}>L’équipe ScreenFlow — screenflow.live</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: ContactConfirmation,
  subject: 'Nous avons bien reçu votre message',
  displayName: 'Contact — confirmation',
  previewData: { name: 'Sara' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '20px 25px' }
const h1 = { fontSize: '22px', fontWeight: 'bold' as const, color: '#202124', margin: '0 0 20px' }
const text = { fontSize: '14px', color: '#3c4043', lineHeight: '1.5', margin: '0 0 20px' }
const footer = { fontSize: '12px', color: '#80868b', margin: '30px 0 0' }
