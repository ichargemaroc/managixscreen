import React from 'react'
import { Body, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  name?: string
  email?: string
  company?: string
  planName?: string
  capacity?: number
  amount?: string
  note?: string
}

const PlanRequestNotification = ({ name, email, company, planName, capacity, amount, note }: Props) => (
  <Html lang="fr" dir="ltr">
    <Head />
    <Preview>Nouvelle demande de forfait ScreenFlow</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Nouvelle demande de forfait</Heading>
        <Text style={text}><strong>Client :</strong> {name ?? '—'}</Text>
        <Text style={text}><strong>E-mail :</strong> {email ?? '—'}</Text>
        <Text style={text}><strong>Société :</strong> {company || '—'}</Text>
        <Text style={text}>
          <strong>Forfait demandé :</strong> {planName ?? '—'}
          {capacity !== undefined ? ` (${capacity} écrans)` : ''}
          {amount ? ` · ${amount}` : ''}
        </Text>
        <Text style={{ ...text, whiteSpace: 'pre-wrap' as const }}><strong>Message du client :</strong>{'\n'}{note || '—'}</Text>
        <Text style={footer}>
          Dès le paiement reçu, activez ce forfait dans Administration › Demandes de forfait.
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: PlanRequestNotification,
  subject: (d: Record<string, any>) => `Demande de forfait : ${d['planName'] ?? 'nouvelle demande'}`,
  displayName: 'Demande de forfait — notification interne',
  previewData: {
    name: 'Sara Alaoui',
    email: 'sara@exemple.ma',
    company: 'Café Atlas',
    planName: 'Pro',
    capacity: 5,
    amount: '349,00 MAD / mois',
    note: 'Bonjour, nous souhaitons équiper 5 écrans dans nos deux salons.',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '20px 25px' }
const h1 = { fontSize: '22px', fontWeight: 'bold' as const, color: '#202124', margin: '0 0 20px' }
const text = { fontSize: '14px', color: '#3c4043', lineHeight: '1.5', margin: '0 0 12px' }
const footer = { fontSize: '12px', color: '#80868b', margin: '30px 0 0' }
