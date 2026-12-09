import { z } from 'zod';

/** Body accepted from external apps updating a playlist banner text. */
export const tickerApiBody = z.object({
  playlist_name: z.string().trim().min(1).max(4096).optional(),
  text: z.string().max(500),
  enabled: z.boolean().optional(),
}).strict();

export const tickerApiResult = z.discriminatedUnion('status', [
  z.object({ status: z.literal(200), playlist_name: z.string() }),
  z.object({ status: z.literal(400) }),
  z.object({ status: z.literal(401) }),
  z.object({ status: z.literal(404) }),
  z.object({ status: z.literal(409) }),
]);

export function bearerToken(header: string | null): string | null {
  const m = /^Bearer\s+([a-f0-9]{64})$/i.exec(header?.trim() ?? '');
  return m?.[1]?.toLowerCase() ?? null;
}
