import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/public/ticker')({
  server: { handlers: {
    OPTIONS: async () => {
      const { tickerHeaders } = await import('@/lib/ticker-api.server');
      return new Response(null, { status: 204, headers: tickerHeaders });
    },
    POST: async ({ request }) => {
      const { handleTickerRequest } = await import('@/lib/ticker-api.server');
      return handleTickerRequest(request);
    },
  } },
});
