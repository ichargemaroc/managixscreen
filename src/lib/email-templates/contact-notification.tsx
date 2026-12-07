import React from 'react'
import { Body, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props { name?: string; email?: string; company?: string; phone?: string; message?: string }

const ContactNotification = ({ name, email, company, phone, message }: Props) => (
  <Html lang="fr" dir="ltr">
    <Head />
    <Preview>Nouveau message de contact ScreenFlow</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Nouveau message de contact</Heading>
        <Text style={text}><strong>Nom :</strong> {name ?? '—'}</Text>
        <Text style={text}><strong>E-mail :</strong> {email ?? '—'}</Text>
        <Text style={text}><strong>Société :</strong> {company || '—'}</Text>
        <Text style={text}><strong>Téléphone :</strong> {phone || '—'}</Text>
        <Text style={{ ...text, whiteSpace: 'pre-wrap' as const }}><strong>Message :</strong>{'\n'}{message ?? ''}</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: ContactNotification,
  subject: (d: Record<string, any>) => `Contact ScreenFlow : ${d['name'] ?? 'nouveau message'}`,
  displayName: 'Contact — notification interne',
  previewData: { name: 'Sara Alaoui', email: 'sara@exemple.ma', company: 'Café Atlas', phone: '+212 600 000 000', message: 'Bonjour, je souhaite équiper 4 écrans.' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '20px 25px' }
const h1 = { fontSize: '22px', fontWeight: 'bold' as const, color: '#202124', margin: '0 0 20px' }
const text = { fontSize: '14px', color: '#3c4043', lineHeight: '1.5', margin: '0 0 12px' }
