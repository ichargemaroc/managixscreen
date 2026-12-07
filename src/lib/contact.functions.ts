import { createServerFn } from '@tanstack/react-start';
import { contactSchema } from './contact-form';
import { submitContactMessage } from './contact.server';

export const sendContactMessage = createServerFn({ method: 'POST' })
  .inputValidator((d) => contactSchema.parse(d))
  .handler(async ({ data }) => submitContactMessage(data));
