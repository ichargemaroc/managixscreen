import type { ComponentType } from 'react'
import { template as trialDay7 } from './trial-day-7'
import { template as trialEnding } from './trial-ending'
import { template as contactNotification } from './contact-notification'
import { template as contactConfirmation } from './contact-confirmation'
import { template as planRequestNotification } from './plan-request-notification'
import { template as planRequestConfirmation } from './plan-request-confirmation'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

/**
 * Template registry — maps template names to their React Email components.
 * Import and register new templates here after creating them in this directory.
 *
 * Example:
 *   import { template as welcomeTemplate } from './welcome'
 *   // then add to TEMPLATES: 'welcome': welcomeTemplate
 */
export const TEMPLATES: Record<string, TemplateEntry> = {
  'trial-day-7': trialDay7,
  'trial-ending': trialEnding,
  'contact-notification': contactNotification,
  'contact-confirmation': contactConfirmation,
  'plan-request-notification': planRequestNotification,
  'plan-request-confirmation': planRequestConfirmation,
  // Add templates here as they are created, e.g.:
  // 'welcome': welcomeTemplate,
}
