import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Content } from '@/player/protocol';

const mocks = vi.hoisted(() => ({ api: vi.fn(), download: vi.fn() }));
vi.mock('@/player/protocol', async importOriginal => ({ ...await importOriginal<typeof import('@/player/protocol')>(), deviceApi: mocks.api }));
vi.mock('@/player/platform', () => ({
  readCredentials: async () => ({ device_id: 'a67f4500-b2f4-4049-9a31-5433f14aad57', device_token: 'a'.repeat(64), paired: true }),
  saveCredentials: vi.fn(), subscribeNetwork: async () => () => {}, keepAwake: async () => () => {}, enterPlayerMode: vi.fn(),
}));
vi.mock('@/player/cache', () => ({ readContent: async () => null, cachedMedia: async () => new Blob(['image']), downloadContent: mocks.download, commandReceipt: vi.fn(), saveReceipt: vi.fn(), clearMediaCache: vi.fn(), musicQueue: () => [] }));
import { TVPlayer } from '@/player/player';

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('retrieves and displays the assigned playlist even when heartbeat temporarily fails', async () => {
  const id = 'a67f4500-b2f4-4049-9a31-5433f14aad57';
  const content: Content = { screen_id: id, assignment_updated_at: '2026-11-21T00:00:00Z', last_sync_at: '2026-11-21T00:00:00Z', playlist: { id, name: 'Updated', updated_at: '2026-11-21T01:00:00Z', items: [{ id, position: 0, display_duration: 23, media: { id, name: 'Updated photo', type: 'image', size: 5, duration: null, download_url: 'https://example.test/photo.png' } }] } };
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  vi.stubGlobal('URL', class extends URL { static override createObjectURL() { return 'blob:updated-photo'; } static override revokeObjectURL() {} });
  mocks.api.mockImplementation(async (operation: string) => {
    if (operation === 'heartbeat') throw new Error('Temporary telemetry outage');
    if (operation === 'content') return content;
    return { commands: [] };
  });
  mocks.download.mockResolvedValue(undefined);
  render(<TVPlayer />);
  expect(await screen.findByRole('img', { name: 'Updated photo' })).toHaveAttribute('src', 'blob:updated-photo');
  expect(mocks.api).toHaveBeenCalledWith('content', expect.objectContaining({ device_id: id }), {});
  expect(mocks.download).toHaveBeenCalledWith(expect.objectContaining({ playlist: expect.objectContaining({ updated_at: '2026-11-21T01:00:00Z' }) }), expect.any(Function));
});
it('displays the enabled playlist ticker after a confirmed content refresh', async () => {
  const id = 'a67f4500-b2f4-4049-9a31-5433f14aad57';
  const content: Content = { screen_id: id, assignment_updated_at: '2026-12-08T23:54:00Z', last_sync_at: '2026-12-08T23:54:00Z', playlist: { id, name: 'CARRION 16/9', updated_at: '2026-12-08T23:54:29Z', ticker: { enabled: true, text: 'Duo Petit-Déj — Café au lait + Viennoiserie au choix à 18 MAD', mode: 'loop', seconds: 45, height: 9, background: '#21b541', opacity: 85, textSize: 3.6, textColor: '#2c2626' }, items: [{ id, position: 0, display_duration: 23, media: { id, name: 'Affiche', type: 'image', size: 5, duration: null, download_url: 'https://example.test/photo.png' } }] } };
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  vi.stubGlobal('URL', class extends URL { static override createObjectURL() { return 'blob:affiche'; } static override revokeObjectURL() {} });
  mocks.api.mockReset(); mocks.download.mockReset(); mocks.download.mockResolvedValue(undefined);
  mocks.api.mockImplementation(async (operation: string) => operation === 'content' ? content : { commands: [] });
  const { container } = render(<TVPlayer />);
  expect(await screen.findByRole('img', { name: 'Affiche' })).toBeInTheDocument();
  const ticker = container.querySelector('.tv-ticker');
  expect(ticker).not.toBeNull();
  expect(ticker).toHaveTextContent('Duo Petit-Déj — Café au lait + Viennoiserie au choix à 18 MAD');
  expect(ticker).toHaveStyle({ height: '9vh', background: '#21b541d9', color: '#2c2626' });
  expect(ticker?.querySelector('.tv-ticker-text')).toHaveStyle({ animationDuration: '45s', animationIterationCount: 'infinite' });
});

it('keeps playback without re-downloading when the server reports no change', async () => {
  const id = 'a67f4500-b2f4-4049-9a31-5433f14aad57';
  const content: Content = { fingerprint: 'f'.repeat(64), screen_id: id, assignment_updated_at: '2026-11-21T00:00:00Z', last_sync_at: '2026-11-21T00:00:00Z', playlist: { id, name: 'P', updated_at: '1', items: [{ id, position: 0, display_duration: 23, media: { id, name: 'Same photo', type: 'image', size: 5, duration: null, download_url: 'https://example.test/p.png' } }] } };
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  vi.stubGlobal('URL', class extends URL { static override createObjectURL() { return 'blob:same'; } static override revokeObjectURL() {} });
  mocks.download.mockReset(); mocks.download.mockResolvedValue(undefined);
  mocks.api.mockReset();
  mocks.api.mockImplementation(async (operation: string, _c: unknown, fields?: { known?: string }) => {
    if (operation === 'content') return fields?.known ? { unchanged: true, fingerprint: 'f'.repeat(64), last_sync_at: '2026-11-21T00:00:00Z' } : content;
    return { commands: [] };
  });
  vi.useFakeTimers({ shouldAdvanceTime: true });
  render(<TVPlayer />);
  await screen.findByRole('img', { name: 'Same photo' });
  const initialContentCalls = mocks.api.mock.calls.filter(([operation]) => operation === 'content').length;
  await act(async () => { await vi.advanceTimersByTimeAsync(29000); });
  expect(mocks.api.mock.calls.filter(([operation]) => operation === 'content')).toHaveLength(initialContentCalls);
  await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
  vi.useRealTimers();
  expect(mocks.api).toHaveBeenCalledWith('content', expect.anything(), { known: 'f'.repeat(64) });
  expect(mocks.download).toHaveBeenCalledTimes(1);
});
