import { describe, expect, it } from 'vitest';
import { publishedPlans } from '@/lib/billing';
import { publicPricingSchema } from '@/lib/public-pricing';

const offers = [
  { id: 'starter', capacity: 2, published: true, catalog_version: 'legacy' },
  { id: 'pro', capacity: 5, published: true, catalog_version: 'launch_2026' },
  { id: 'business', capacity: 15, published: true, catalog_version: 'launch_2026' },
  { id: 'enterprise50', capacity: 50, published: true, catalog_version: 'launch_2026' },
  { id: 'enterprise100', capacity: 100, published: true, catalog_version: 'legacy' },
  { id: 'hidden', capacity: 10, published: false, catalog_version: 'legacy' },
];

describe('catalogue unique', () => {
  it('réunit les cinq forfaits publiés sans séparation historique', () => {
    expect(publishedPlans(offers).map(plan => plan.id)).toEqual([
      'starter', 'pro', 'business', 'enterprise50', 'enterprise100',
    ]);
  });
  it('ne propose pas les forfaits masqués', () => {
    expect(publishedPlans(offers).some(plan => plan.id === 'hidden')).toBe(false);
  });
  it('conserve les données des forfaits existants', () => {
    const before = structuredClone(offers);
    publishedPlans(offers);
    expect(offers).toEqual(before);
  });
  it('accepte aussi les offres publiées sans montant configuré', () => {
    const data = publicPricingSchema.parse({
      currency: 'MAD', annual_discount_percent: 0, trial_days: 14, trial_capacity: 2,
      plans: [{ id: 'quote', name: 'Sur devis', capacity: 100, monthly_amount: null }],
    });
    expect(data.plans.map(plan => plan.monthly_amount)).toEqual([null]);
  });
});