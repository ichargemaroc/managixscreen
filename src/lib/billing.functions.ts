import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { billingAccountSchema, billingAdminSchema, billingClientSchema, billingError, billingMoney, planInputSchema, settingsInputSchema, trialSettingsInputSchema, grantInputSchema, planRequestInputSchema, planRequestCreatedSchema, planRequestMineSchema, planRequestsAdminSchema } from './billing';

export const getBillingAccount = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data, error } = await context.supabase.rpc('billing_my_account');
  if (error) throw new Error('Votre abonnement n’a pas pu être chargé.');
  return billingAccountSchema.parse(data);
});
export const getBillingAdmin = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ page: z.number().int().min(0).max(100000) })).handler(async ({ context, data }) => {
  const result = await context.supabase.rpc('billing_admin_overview', { p_page: data.page });
  if (result.error) throw new Error('Administration réservée aux administrateurs de Screenflow.');
  return billingAdminSchema.parse(result.data);
});
export const getBillingClient = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ userId: z.string().uuid() })).handler(async ({ context, data }) => {
  const result = await context.supabase.rpc('billing_admin_client', { p_user: data.userId });
  if (result.error) throw new Error('Accès client refusé.');
  return billingClientSchema.parse(result.data);
});
export const saveBillingPlan = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(planInputSchema).handler(async ({ context, data }) => {
  const result = await context.supabase.rpc('billing_admin_save_plan', { ...(data.id ? { p_id: data.id } : {}), p_name: data.name, p_capacity: data.capacity, ...(data.amount !== null ? { p_amount: data.amount } : {}), p_published: data.published });
  if (result.error) throw new Error(billingError(result.error.message));
  return result.data;
});
export const deleteBillingPlan = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ id: z.string().uuid() })).handler(async ({ context, data }) => {
  const result = await context.supabase.rpc('billing_admin_delete_plan', { p_id: data.id });
  if (result.error) throw new Error(result.error.message.includes('plan_in_use') ? 'Ce forfait est utilisé par des abonnements : masquez-le plutôt que de le supprimer.' : 'Suppression refusée.');
});
export const saveBillingSettings = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(settingsInputSchema).handler(async ({ context, data }) => {
  const result = await context.supabase.rpc('billing_admin_settings', { p_currency: data.currency, p_discount: data.discount, p_grace: data.grace });
  if (result.error) throw new Error(billingError(result.error.message));
});
export const changeBillingAccess = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ userId: z.string().uuid(), action: z.enum(['suspend', 'reactivate', 'trial_plan']), planId: z.string().uuid().nullable() })).handler(async ({ context, data }) => {
  const result = await context.supabase.rpc('billing_admin_access', { p_user: data.userId, p_action: data.action, ...(data.planId ? { p_plan: data.planId } : {}) });
  if (result.error) throw new Error(billingError(result.error.message));
});
export const changeScreenEntitlement = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ screenId: z.string().uuid(), active: z.boolean() })).handler(async ({ context, data }) => {
  const result = await context.supabase.rpc('set_screen_entitlement', { p_screen: data.screenId, p_active: data.active });
  if (result.error) throw new Error(billingError(result.error.message));
});
export const saveTrialSettings = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(trialSettingsInputSchema).handler(async ({ context, data }) => {
  const result = await context.supabase.rpc('billing_admin_trial_settings', { p_days: data.days, p_capacity: data.capacity, p_one_per_email: data.onePerEmail });
  if (result.error) throw new Error(billingError(result.error.message));
});
export const grantBillingAccess = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(grantInputSchema).handler(async ({ context, data }) => {
  const result = await context.supabase.rpc('billing_admin_grant', { p_user: data.userId, p_kind: data.kind, p_value: data.value, ...(data.until ? { p_until: data.until } : {}) });
  if (result.error) throw new Error(billingError(result.error.message));
});
export const scheduleDowngrade = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ planId: z.string().uuid().nullable(), keep: z.array(z.string().uuid()).max(100000) })).handler(async ({ context, data }) => {
  const result = await context.supabase.rpc('billing_schedule_downgrade', { p_plan: data.planId as string, p_keep: data.keep });
  if (result.error) throw new Error(billingError(result.error.message));
});

/** A client asks to move to a published plan; payment is settled out of band. */
export const requestBillingPlan = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(planRequestInputSchema).handler(async ({ context, data }) => {
  const created = await context.supabase.rpc('plan_request_create', { p_plan: data.planId, p_note: data.note ?? '' });
  if (created.error) throw new Error(billingError(created.error.message));
  const info = planRequestCreatedSchema.parse(created.data);
  const { sendTemplateEmail } = await import('@/lib/email-templates/send-email');
  try {
    await sendTemplateEmail('plan-request-notification', 'karim.gharbi@me.com', {
      templateData: {
        name: info.full_name ?? undefined,
        email: info.email ?? undefined,
        company: info.org_name ?? undefined,
        planName: info.plan_name,
        capacity: info.plan_capacity,
        amount: info.plan_amount !== null ? billingMoney(info.plan_amount, info.currency) : undefined,
        note: info.note ?? undefined,
      },
      idempotencyKey: `plan-request-notify-${info.id}`,
    });
    if (info.email) {
      await sendTemplateEmail('plan-request-confirmation', info.email, {
        templateData: { name: info.full_name ?? undefined, planName: info.plan_name, capacity: info.plan_capacity },
        idempotencyKey: `plan-request-confirm-${info.id}`,
      });
    }
  } catch (error) {
    console.error('plan request email', error instanceof Error ? error.message : 'error');
  }
  return { ok: true as const };
});

/** The client's own latest request, so the Abonnement page can show its progress. */
export const getPlanRequestMine = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const result = await context.supabase.rpc('plan_request_my');
  if (result.error) throw new Error('Votre demande n’a pas pu être chargée.');
  return planRequestMineSchema.parse(result.data ?? null);
});

export const getPlanRequests = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ page: z.number().int().min(0).max(100000) })).handler(async ({ context, data }) => {
  const result = await context.supabase.rpc('plan_requests_list', { p_page: data.page });
  if (result.error) throw new Error('Administration réservée aux administrateurs de Screenflow.');
  return planRequestsAdminSchema.parse(result.data);
});

export const handlePlanRequest = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(z.object({ id: z.string().uuid(), action: z.enum(['contacted', 'declined', 'activated']) })).handler(async ({ context, data }) => {
  const result = await context.supabase.rpc('plan_request_handle', { p_id: data.id, p_action: data.action });
  if (result.error) throw new Error(billingError(result.error.message));
});
