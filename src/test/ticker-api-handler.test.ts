import { beforeEach, describe, expect, it, vi } from 'vitest';
import { handleTickerRequest } from '@/lib/ticker-api.server';
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), lookup: vi.fn() }));
vi.mock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: {
  from: () => ({ select: () => ({ eq: () => ({ maybeSingle: mocks.lookup }) }) }),
  rpc: mocks.rpc,
} }));
vi.mock('@/lib/device-protocol', () => ({ hashDeviceToken: async () => 'hashed-test-token' }));
const request = (body: unknown, token: string | null = 'a'.repeat(64)) => new Request('https://example.test/api/public/ticker', {
  method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body),
});
beforeEach(() => {
  vi.resetAllMocks();
  mocks.lookup.mockResolvedValue({ data: { playlist_id: 'bound-playlist' }, error: null });
  mocks.rpc.mockImplementation(async (name: string) => ({ data: name === 'consume_device_limit' ? true : { status: 200, playlist_name: 'Promotions Founty' }, error: null }));
});
describe('HTTP ticker targeting', () => {
  it('preserves the default key binding when no name is supplied', async () => {
    const response = await handleTickerRequest(request({ text: 'Ancien appel' }));
    expect(response.status).toBe(200);
    expect(mocks.rpc).toHaveBeenLastCalledWith('set_playlist_ticker_target', { p_hash: 'hashed-test-token', p_text: 'Ancien appel', p_enabled: null });
    expect(await response.json()).toEqual({ ok: true, playlist_name: 'Promotions Founty' });
  });
  it('trims the name and passes only the requested text/enabled to the atomic RPC', async () => {
    const response = await handleTickerRequest(request({ playlist_name: '  Promotions Founty\t', text: 'Café offert aujourd’hui', enabled: true }));
    expect(response.status).toBe(200);
    expect(mocks.rpc).toHaveBeenLastCalledWith('set_playlist_ticker_target', { p_hash: 'hashed-test-token', p_text: 'Café offert aujourd’hui', p_enabled: true, p_playlist_name: 'Promotions Founty' });
  });
  it.each([404, 409])('propagates %i without another write or a default-name retry', async status => {
    mocks.rpc.mockImplementation(async (name: string) => ({ data: name === 'consume_device_limit' ? true : { status } }));
    const response = await handleTickerRequest(request({ playlist_name: 'Unknown or ambiguous', text: 'Texte' }));
    expect(response.status).toBe(status);
    expect(mocks.rpc).toHaveBeenCalledTimes(2);
    expect(await response.json()).not.toHaveProperty('ok');
  });
  it('rejects an incorrect key before validation, limits or writes', async () => {
    mocks.lookup.mockResolvedValue({ data: null });
    const response = await handleTickerRequest(request({ text: 'Texte' }));
    expect(response.status).toBe(401); expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('rejects a missing key', async () => {
    expect((await handleTickerRequest(request({ text: 'Texte' }, null))).status).toBe(401);
    expect(mocks.lookup).not.toHaveBeenCalled();
  });
  it('preserves false to disable only the resolved target', async () => {
    expect((await handleTickerRequest(request({ playlist_name: 'Promotions Founty', text: 'Texte', enabled: false }))).status).toBe(200);
    expect(mocks.rpc).toHaveBeenLastCalledWith('set_playlist_ticker_target', expect.objectContaining({ p_enabled: false, p_playlist_name: 'Promotions Founty' }));
  });
  it.each([{ text: 'Texte', playlist_name: ' \t\n' }, { text: 'Texte', playlist_name: null }, { enabled: true }, { text: 'Texte', enabled: 'false' }, { text: 'Texte', extra: true }, { text: 'x'.repeat(5000) }])('returns 400 without writes for invalid body %j', async body => {
    expect((await handleTickerRequest(request(body))).status).toBe(400); expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('returns 400 for malformed JSON', async () => {
    const req = request({});
    expect((await handleTickerRequest(new Request(req, { body: '{' }))).status).toBe(400);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('does not claim success after an RPC failure and never logs credentials', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.rpc.mockRejectedValue(new Error('sensitive error'));
    const response = await handleTickerRequest(request({ text: 'Texte' }));
    expect(response.status).toBe(503); expect(log).not.toHaveBeenCalled(); log.mockRestore();
  });
  it.each([200, 400, 401, 404, 409])('adds no-store to status %i', async status => {
    mocks.rpc.mockImplementation(async (name: string) => ({ data: name === 'consume_device_limit' ? true : { status, playlist_name: 'Promotions Founty' } }));
    const response = await handleTickerRequest(request({ text: 'Texte' }));
    expect(response.status).toBe(status); expect(response.headers.get('cache-control')).toBe('no-store');
  });
});
