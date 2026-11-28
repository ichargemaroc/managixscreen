import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Media, PlaylistItem } from '@/lib/store';

vi.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: 'https://example.com/media', isPending: false, isError: false }) }));
vi.mock('@/lib/store', () => ({ mediaPreviewOptions: () => ({}) }));
vi.mock('@/components/media-thumbnail', () => ({ MediaThumbnail: () => null }));
import { PlaylistPreviewDialog } from '@/components/playlist-preview';

const media: Media[] = [
  { id: 'image', name: 'Image', type: 'image', size: 1, duration: null, path: 'image.png', url: '', createdAt: '' },
  { id: 'video', name: 'Video', type: 'video', size: 2, duration: 60, path: 'video.mp4', url: '', createdAt: '' },
  { id: 'web', name: 'Web', type: 'webpage', size: 0, duration: 60, path: '', url: 'https://example.com', createdAt: '' },
];
const entry = (id: string, mediaId: string, duration: number): PlaylistItem => ({ id, mediaId, duration });
beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

it('does not consume the image display duration while it is still loading', async () => {
  render(<PlaylistPreviewDialog open onOpenChange={() => {}} name="Test" items={[entry('1', 'image', 10), entry('2', 'web', 60)]} media={media} />);
  const image = screen.getByRole('img', { name: 'Image' });
  await act(async () => { await vi.advanceTimersByTimeAsync(15000); });
  expect(screen.queryByTitle('Web')).toBeNull();
  fireEvent.load(image);
  await act(async () => { await vi.advanceTimersByTimeAsync(9999); });
  expect(screen.queryByTitle('Web')).toBeNull();
  await act(async () => { await vi.advanceTimersByTimeAsync(1); });
  expect(screen.getByTitle('Web')).toBeVisible();
});

it('starts the full webpage duration only after the frame loads', async () => {
  render(<PlaylistPreviewDialog open onOpenChange={() => {}} name="Test" items={[entry('1', 'web', 60), entry('2', 'image', 10)]} media={media} />);
  const frame = screen.getByTitle('Web');
  await act(async () => { await vi.advanceTimersByTimeAsync(70000); });
  expect(screen.queryByRole('img', { name: 'Image' })).toBeNull();
  fireEvent.load(frame);
  await act(async () => { await vi.advanceTimersByTimeAsync(59999); });
  expect(screen.getByTitle('Web')).toBe(frame);
  await act(async () => { await vi.advanceTimersByTimeAsync(1); });
  expect(screen.getByRole('img', { name: 'Image' })).toBeVisible();
});

it('plays videos to their end and pauses the video when preview is paused', async () => {
  const view = render(<PlaylistPreviewDialog open onOpenChange={() => {}} name="Test" items={[entry('1', 'video', 10), entry('2', 'image', 10)]} media={media} />);
  const video = view.baseElement.querySelector('video');
  if (!video) throw new Error('Missing video');
  fireEvent.loadedData(video);
  await act(async () => { await vi.advanceTimersByTimeAsync(20000); });
  expect(screen.queryByRole('img', { name: 'Image' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Mettre en pause' }));
  expect(video.pause).toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Reprendre la lecture' }));
  fireEvent.ended(video);
  expect(screen.getByRole('img', { name: 'Image' })).toBeVisible();
});