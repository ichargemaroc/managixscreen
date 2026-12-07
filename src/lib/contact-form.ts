import { z } from 'zod';

export const contactSchema = z.object({
  name: z.string().trim().min(1, 'Indiquez votre nom.').max(100, '100 caractères maximum.'),
  email: z.string().trim().email('Adresse e-mail invalide.').max(255),
  company: z.string().trim().max(120, '120 caractères maximum.').optional().default(''),
  phone: z.string().trim().max(40, '40 caractères maximum.').optional().default(''),
  message: z.string().trim().min(10, 'Votre message doit contenir au moins 10 caractères.').max(2000, '2000 caractères maximum.'),
});
export type ContactInput = z.infer<typeof contactSchema>;
