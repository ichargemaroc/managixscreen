import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LiveStreamVideo } from '@/components/live-stream-video';

const mock = vi.hoisted(() => ({ handlers: new Map<string, (...args: any[]) => void>(), source: vi.fn(), destroy: vi.fn(), config: vi.fn() }));
vi.mock('hls.js', () => ({ default: class {
  static isSupported() { return true; }
  static Events = { ERROR: 'error', MANIFEST_PARSED: 'manifest' };
  static ErrorTypes = { NETWORK_ERROR: 'network', MEDIA_ERROR: 'media' };
  constructor(config: unknown) { mock.config(config); }
  on(event: string, handler: (...args: any[]) => void) { mock.handlers.set(event, handler); }
  loadSource = mock.source;
  attachMedia() {}
  destroy = mock.destroy;
} }));
beforeEach(() => {
  vi.useFakeTimers(); mock.handlers.clear(); vi.clearAllMocks();
  vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('');
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); });

it('loads the cleaned stream and explicitly starts after the HLS manifest', async () => {
  render(<LiveStreamVideo url={'https://example.com/live.m3u8\u2060'} />);
  await act(async () => {});
  expect(mock.source).toHaveBeenCalledWith('https://example.com/live.m3u8');
  await act(async () => { mock.handlers.get('manifest')?.(); });
  expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
});
it('caps live video resolution to the display and bounds buffer memory', async () => {
  render(<LiveStreamVideo url="https://example.com/live.m3u8" />);
  await act(async () => {});
  expect(mock.config).toHaveBeenCalledWith(expect.objectContaining({ capLevelToPlayerSize: true, maxBufferLength: 20, maxBufferSize: 30 * 1024 * 1024 }));
});
it('reports an access refusal without retrying indefinitely', async () => {
  const state = vi.fn(); render(<LiveStreamVideo url="https://example.com/live.m3u8" onState={state} />);
  await act(async () => {});
  act(() => mock.handlers.get('error')?.('error', { fatal: true, type: 'network', response: { code: 403 } }));
  expect(state).toHaveBeenLastCalledWith('error', 'http_403');
});
it('ends an initial load that never starts', async () => {
  const state = vi.fn(); render(<LiveStreamVideo url="https://example.com/live.m3u8" onState={state} />);
  await act(async () => { await vi.advanceTimersByTimeAsync(20000); });
  expect(state).toHaveBeenLastCalledWith('error', 'webpage_stream');
});
it('retries muted when the browser blocks sound autoplay', async () => {
  const play = vi.mocked(HTMLMediaElement.prototype.play);
  play.mockRejectedValueOnce(new DOMException('Gesture required', 'NotAllowedError')).mockResolvedValue();
  const view = render(<LiveStreamVideo url="https://example.com/live.m3u8" />);
  await act(async () => {});
  await act(async () => { mock.handlers.get('manifest')?.(); });
  expect(play).toHaveBeenCalledTimes(2);
  expect(view.container.querySelector('video')?.muted).toBe(true);
});
it('uses native HLS without loading hls.js when supported', async () => {
  vi.mocked(HTMLMediaElement.prototype.canPlayType).mockReturnValue('probably');
  const view = render(<LiveStreamVideo url="https://example.com/live.m3u8" />);
  await act(async () => {});
  expect(view.container.querySelector('video')?.src).toBe('https://example.com/live.m3u8');
  expect(mock.source).not.toHaveBeenCalled();
});