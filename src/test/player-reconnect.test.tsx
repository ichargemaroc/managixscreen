import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { TVPlayer } from '@/player/player';
import { DeviceApiError, mayAttempt, OFFLINE_PROBE_MS } from '@/player/protocol';

const identity = vi.hoisted(() => ({ device_id: 'a67f4500-b2f4-4049-9a31-5433f14aad57', device_token: 'a'.repeat(64), pairing_code: '123456', expires_at: 1, paired: true }));
const mocks = vi.hoisted(() => ({ api: vi.fn(), save: vi.fn(), read: vi.fn(), clear: vi.fn(), network: (_online: boolean) => {} }));
vi.mock('@/player/platform', () => ({
  readCredentials: mocks.read, saveCredentials: mocks.save,
  subscribeNetwork: async (listener: (online: boolean) => void) => { mocks.network = listener; return () => {}; }, keepAwake: async () => () => {}, enterPlayerMode: vi.fn(),
}));
vi.mock('@/player/cache', () => ({ readContent: async () => null, downloadContent: vi.fn(), clearMediaCache: mocks.clear, cachedMedia: vi.fn(), commandReceipt: vi.fn(), saveReceipt: vi.fn(), saveEntitlement: vi.fn(), musicQueue: () => [] }));
vi.mock('@/player/device-storage', () => ({ readDeviceStorage: async () => null }));
vi.mock('@/player/protocol', async original => ({ ...await original<typeof import('@/player/protocol')>(), deviceApi: mocks.api }));
// The player loads this module at start; loading it first keeps the start inside the simulated clock.
beforeAll(async () => { await import('@capacitor/core'); });
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.restoreAllMocks(); vi.useRealTimers(); });

const operations = () => mocks.api.mock.calls.map(([operation]) => operation as string);

it.each(['content', 'heartbeat'] as const)('preserves pairing after a 503 from %s and resumes server synchronization', async failedOperation => {
  vi.useFakeTimers();
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  mocks.read.mockResolvedValue(identity);
  let unavailable = true;
  mocks.api.mockImplementation(async (operation: string) => {
    if (operation === failedOperation && unavailable) throw new DeviceApiError(503);
    if (operation === 'content') return { screen_id: identity.device_id, assignment_updated_at: 'now', last_sync_at: 'now', playlist: null };
    return operation === 'commands' ? { commands: [] } : {};
  });
  render(<TVPlayer />);
  await act(async () => { await vi.advanceTimersByTimeAsync(100); });
  expect(operations()).toContain(failedOperation);
  expect(mocks.save).not.toHaveBeenCalled();
  expect(mocks.clear).not.toHaveBeenCalled();
  unavailable = false;
  const attempts = operations().filter(operation => operation === failedOperation).length;
  await act(async () => { await vi.advanceTimersByTimeAsync(31000); });
  expect(operations().filter(operation => operation === failedOperation).length).toBeGreaterThan(attempts);
  expect(mocks.save).not.toHaveBeenCalled();
  expect(mocks.clear).not.toHaveBeenCalled();
  expect(operations()).not.toContain('request');
});

it('slows attempts while the device reports no network but never stops them', () => {
  const probe = { current: 1000 };
  expect(mayAttempt(probe, false, 1000 + OFFLINE_PROBE_MS - 1)).toBe(false);
  expect(mayAttempt(probe, false, 1000 + OFFLINE_PROBE_MS)).toBe(true);
  expect(mayAttempt(probe, false, 1000 + OFFLINE_PROBE_MS + 1)).toBe(false);
  expect(mayAttempt(probe, true, 0)).toBe(true);
});

it('reconnects a paired TV to the server although the device still reports no network', async () => {
  vi.useFakeTimers();
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  mocks.read.mockResolvedValue(identity);
  mocks.api.mockImplementation(async (operation: string) => operation === 'commands' ? { commands: [] } : operation === 'content' ? Promise.reject(new Error('offline')) : {});
  render(<TVPlayer />);
  await act(async () => { await vi.advanceTimersByTimeAsync(20000); });
  expect(mocks.api).not.toHaveBeenCalled();
  await act(async () => { await vi.advanceTimersByTimeAsync(45000); });
  expect(operations()).toEqual(expect.arrayContaining(['heartbeat', 'content', 'commands']));
  expect(operations()).not.toContain('request');
  expect(mocks.save).not.toHaveBeenCalled();
  expect(mocks.clear).not.toHaveBeenCalled();
});

it('keeps signalling presence while a media download is still running', async () => {
  vi.useFakeTimers();
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  mocks.read.mockResolvedValue(identity);
  mocks.api.mockImplementation((operation: string) => operation === 'content' ? new Promise(() => {}) : Promise.resolve(operation === 'commands' ? { commands: [] } : {}));
  render(<TVPlayer />);
  await act(async () => { await vi.advanceTimersByTimeAsync(100); });
  expect(operations()).toContain('heartbeat');
  await act(async () => { await vi.advanceTimersByTimeAsync(95000); });
  expect(operations().filter(operation => operation === 'content')).toHaveLength(1);
  expect(operations().filter(operation => operation === 'heartbeat').length).toBeGreaterThanOrEqual(3);
});

it('reads the saved pairing again by itself after a failed start, without enrolling again', async () => {
  vi.useFakeTimers();
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  mocks.read.mockRejectedValueOnce(new Error('Keystore not ready')).mockResolvedValue(identity);
  mocks.api.mockImplementation(async (operation: string) => operation === 'commands' ? { commands: [] } : operation === 'content' ? Promise.reject(new Error('offline')) : {});
  render(<TVPlayer />);
  await act(async () => { await vi.advanceTimersByTimeAsync(100); });
  expect(screen.getByRole('button', { name: 'Réessayer le démarrage' })).toBeInTheDocument();
  expect(mocks.api).not.toHaveBeenCalled();
  await act(async () => { await vi.advanceTimersByTimeAsync(16000); });
  expect(screen.queryByRole('button', { name: 'Réessayer le démarrage' })).toBeNull();
  expect(operations()).toContain('heartbeat');
  expect(operations()).not.toContain('request');
  expect(mocks.save).not.toHaveBeenCalled();
});

it('keeps the one-minute pause after the server limits commands, even when the network state flips', async () => {
  vi.useFakeTimers();
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  mocks.read.mockResolvedValue(identity);
  mocks.api.mockImplementation(async (operation: string) => {
    if (operation === 'commands') throw new DeviceApiError(429);
    if (operation === 'content') return { screen_id: identity.device_id, assignment_updated_at: 'now', last_sync_at: 'now', playlist: null };
    return {};
  });
  const polls = () => operations().filter(operation => operation === 'commands').length;
  render(<TVPlayer />);
  await act(async () => { await vi.advanceTimersByTimeAsync(100); });
  expect(polls()).toBe(1);
  await act(async () => { mocks.network(false); await vi.advanceTimersByTimeAsync(1000); });
  await act(async () => { mocks.network(true); await vi.advanceTimersByTimeAsync(20000); });
  expect(polls()).toBe(1);
  await act(async () => { await vi.advanceTimersByTimeAsync(50000); });
  expect(polls()).toBe(2);
});
