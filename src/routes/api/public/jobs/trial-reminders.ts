import { createFileRoute } from '@tanstack/react-router'
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth'

// Daily: J+7 after trial start, and 2 days before trial end (J+12 of 14).
export const Route = createFileRoute('/api/public/jobs/trial-reminders')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request)
        if (authFailure) return authFailure

        const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
        const { sendTemplateEmail } = await import('@/lib/email-templates/send-email')

        const day = (offset: number) => {
          const d = new Date()
          d.setUTCHours(0, 0, 0, 0)
          d.setUTCDate(d.getUTCDate() + offset)
          return d.toISOString()
        }
        const jobs = [
          { template: 'trial-day-7', column: 'trial_started_at', from: day(-7), to: day(-6) },
          { template: 'trial-ending', column: 'trial_ends_at', from: day(2), to: day(3) },
        ] as const

        let sent = 0
        let failed = 0
        for (const job of jobs) {
          const { data: subs, error } = await supabaseAdmin
            .from('subscriptions')
            .select('user_id, trial_ends_at')
            .eq('status', 'trial')
            .gte(job.column, job.from)
            .lt(job.column, job.to)
          if (error) { console.error('trial-reminders query', error.message); continue }
          const ids = (subs ?? []).map((s) => s.user_id)
          if (!ids.length) continue
          const { data: profiles } = await supabaseAdmin
            .from('profiles').select('id, email, full_name').in('id', ids)
          for (const sub of subs ?? []) {
            const p = profiles?.find((x) => x.id === sub.user_id)
            if (!p?.email) continue
            const daysLeft = sub.trial_ends_at
              ? Math.max(1, Math.ceil((Date.parse(sub.trial_ends_at) - Date.now()) / 86400000))
              : undefined
            try {
              const r = await sendTemplateEmail(job.template, p.email, {
                templateData: { name: p.full_name ?? undefined, daysLeft },
                idempotencyKey: `${job.template}-${sub.user_id}-${sub.trial_ends_at ?? ''}`,
              })
              if (r.sent) sent++
            } catch (e) {
              failed++
              console.error('trial-reminders send', e instanceof Error ? e.message : 'error')
            }
          }
        }
        return Response.json({ sent, failed })
      },
    },
  },
})
