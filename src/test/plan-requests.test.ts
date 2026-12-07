import { describe, expect, it } from 'vitest';
import { PLAN_REQUEST_LABELS, billingError, planRequestInputSchema, planRequestsAdminSchema } from '@/lib/billing';

describe('Screenflow plan requests', () => {
  it('accepts a request for a plan with an optional message', () => {
    expect(planRequestInputSchema.safeParse({ planId: '11111111-1111-4111-8111-111111111111' }).success).toBe(true);
    expect(planRequestInputSchema.safeParse({ planId: '11111111-1111-4111-8111-111111111111', note: 'Nous voulons 5 écrans.' }).success).toBe(true);
  });

  it('refuses a request without a valid plan or with a message over 1000 characters', () => {
    expect(planRequestInputSchema.safeParse({ planId: 'not-a-uuid' }).success).toBe(false);
    expect(planRequestInputSchema.safeParse({ planId: '11111111-1111-4111-8111-111111111111', note: 'a'.repeat(1001) }).success).toBe(false);
  });

  it('answers a second request with the French message about the one already open', () => {
    expect(billingError('PLAN_REQUEST_PENDING')).toContain('déjà une demande de forfait en cours');
    expect(billingError('UNKNOWN_PLAN')).toContain('plus disponible');
    expect(billingError('REQUEST_CLOSED')).toContain('déjà été traitée');
  });

  it('labels every state in French', () => {
    expect(PLAN_REQUEST_LABELS.pending).toBe('En attente');
    expect(PLAN_REQUEST_LABELS.contacted).toBe('Client contacté');
    expect(PLAN_REQUEST_LABELS.activated).toBe('Forfait activé');
    expect(PLAN_REQUEST_LABELS.declined).toBe('Refusée');
  });

  it('reads the requests an administrator sees, including a plan without a price', () => {
    const parsed = planRequestsAdminSchema.safeParse({
      requests: [{
        id: '11111111-1111-4111-8111-111111111111',
        user_id: '22222222-2222-4222-8222-222222222222',
        plan_id: '33333333-3333-4333-8333-333333333333',
        status: 'pending',
        note: null,
        created_at: '2026-12-07T10:00:00.000Z',
        handled_at: null,
        plan_name: 'Pro',
        plan_capacity: 5,
        plan_amount: null,
        email: null,
        full_name: null,
        org_name: null,
      }],
      total: 1,
      pending: 1,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.requests[0]?.plan_amount).toBeNull();
  });
});
