import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { hashDeviceToken } from '@/lib/device-protocol';
import { bearerToken, tickerApiBody, tickerApiResult } from '@/lib/ticker-api';

export const tickerHeaders = {
  'Cache-Control': 'no-store',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
};
const reply = (value: unknown, status = 200) => Response.json(value, { status, headers: tickerHeaders });

/** Never log headers, tokens or raw errors from this credential-bearing endpoint. */
export async function handleTickerRequest(request: Request): Promise<Response> {
  try {
    const token = bearerToken(request.headers.get('authorization'));
    if (!token) return reply({ error: 'Clé API manquante ou invalide' }, 401);
    const hash = await hashDeviceToken(token);
    const { data: key, error: keyError } = await supabaseAdmin.from('playlist_ticker_keys')
      .select('playlist_id').eq('token_hash', hash).maybeSingle();
    if (keyError) return reply({ error: 'Service indisponible' }, 503);
    if (!key) return reply({ error: 'Clé API invalide' }, 401);
    const raw = await request.text();
    if (raw.length > 4096) return reply({ error: 'Demande trop volumineuse' }, 400);
    let body;
    try { body = tickerApiBody.parse(JSON.parse(raw)); }
    catch { return reply({ error: 'Corps invalide : text (500 caractères max), enabled booléen et playlist_name non vide facultatifs.' }, 400); }
    const { data: allowed, error: limitError } = await supabaseAdmin.rpc('consume_device_limit', { p_key: `ticker:${hash}`, p_max: 60, p_seconds: 60 });
    if (limitError || !allowed) return reply({ error: 'Trop de demandes. Réessayez dans une minute.' }, 429);
    // Revalidate and lock the key, resolve ONLY its authorized scope, then write atomically.
    const { data, error } = await supabaseAdmin.rpc('set_playlist_ticker_target', {
      p_hash: hash, p_text: body.text,
      p_enabled: body.enabled ?? null as unknown as boolean,
      ...(body.playlist_name === undefined ? {} : { p_playlist_name: body.playlist_name }),
    });
    const result = tickerApiResult.safeParse(data);
    if (error || !result.success) return reply({ error: 'Service indisponible' }, 503);
    if (result.data.status === 200) return reply({ ok: true, playlist_name: result.data.playlist_name });
    const errors = { 400: 'Corps invalide', 401: 'Clé API invalide', 404: 'Playlist autorisée introuvable', 409: 'Nom de playlist ambigu' };
    return reply({ error: errors[result.data.status] }, result.data.status);
  } catch { return reply({ error: 'Service indisponible' }, 503); }
}
