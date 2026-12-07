import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Media, Playlist, PlaylistItem } from '@/lib/store';

vi.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: 'https://example.com/media', isPending: false, isError: false }) }));
vi.mock('@/lib/store', () => ({ mediaPreviewOptions: () => ({}) }));
vi.mock('@/components/media-thumbnail', () => ({ MediaThumbnail: () => null }));
vi.mock('@/components/video-thumbnail', () => ({ VideoThumbnail: () => null }));
vi.mock('@/components/webpage-preview', () => ({ WebpagePreview: () => null }));

import { PlaylistStoryboard } from '@/components/playlist-storyboard';

const media: Media[] = [
  { id: 'a', name: 'Photo A', type: 'image', size: 1, duration: null, path: 'a.png', url: '', createdAt: '' },
  { id: 'b', name: 'Photo B', type: 'image', size: 1, duration: null, path: 'b.png', url: '', createdAt: '' },
  { id: 'c', name: 'Vidéo C', type: 'video', size: 1, duration: 30, path: 'c.mp4', url: '', createdAt: '' },
];
const playlists: Playlist[] = [{ id: 'p1', name: 'Menu du jour', description: '', items: [], createdAt: '' }];
const entry = (id: string, mediaId: string, duration: number): PlaylistItem => ({ id, mediaId, duration });

const renderStrip = (items: PlaylistItem[], extra: Partial<Parameters<typeof PlaylistStoryboard>[0]> = {}) => {
  const onItemsChange = vi.fn();
  const onAddMedia = vi.fn();
  const onInsertMedia = vi.fn();
  const onPreview = vi.fn();
  render(
    <PlaylistStoryboard
      items={items}
      media={media}
      playlists={playlists}
      busy={false}
      onItemsChange={onItemsChange}
      onAddMedia={onAddMedia}
      onInsertMedia={onInsertMedia}
      onPreview={onPreview}
      {...extra}
    />,
  );
  return { onItemsChange, onAddMedia, onInsertMedia, onPreview };
};

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it('shows every frame of the playlist in order, with its position and duration', () => {
  renderStrip([entry('1', 'a', 10), entry('2', 'b', 20)]);
  expect(screen.getByRole('button', { name: 'Afficher Photo A' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Afficher Photo B' })).toBeVisible();
  expect(screen.getByText('10 s')).toBeVisible();
  expect(screen.getByText('20 s')).toBeVisible();
});

it('keeps the preview panel on the frame the user selected', () => {
  renderStrip([entry('1', 'a', 10), entry('2', 'b', 20)]);
  expect(screen.getByLabelText('Durée de Photo A en secondes')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Afficher Photo B' }));
  expect(screen.queryByLabelText('Durée de Photo A en secondes')).toBeNull();
  expect(screen.getByLabelText('Durée de Photo B en secondes')).toBeVisible();
});

it('moves the selected frame one place later in the sequence', () => {
  const { onItemsChange } = renderStrip([entry('1', 'a', 10), entry('2', 'b', 20)]);
  fireEvent.click(screen.getByRole('button', { name: 'Déplacer après' }));
  expect(onItemsChange).toHaveBeenCalledWith([entry('2', 'b', 20), entry('1', 'a', 10)]);
});

it('removes only the selected frame', () => {
  const { onItemsChange } = renderStrip([entry('1', 'a', 10), entry('2', 'b', 20)]);
  fireEvent.click(screen.getByRole('button', { name: 'Retirer Photo A' }));
  expect(onItemsChange).toHaveBeenCalledWith([entry('2', 'b', 20)]);
});

it('changes the displayed duration of the selected photo only', () => {
  const { onItemsChange } = renderStrip([entry('1', 'a', 10), entry('2', 'b', 20)]);
  fireEvent.change(screen.getByLabelText('Durée de Photo A en secondes'), { target: { value: '7' } });
  expect(onItemsChange).toHaveBeenCalledWith([entry('1', 'a', 7), entry('2', 'b', 20)]);
});

it('shows an inserted playlist as one locked frame with its own name', () => {
  const items: PlaylistItem[] = [
    { id: '1', mediaId: 'a', duration: 5, blockPlaylistId: 'p1' },
    { id: '2', mediaId: 'b', duration: 6, blockPlaylistId: 'p1' },
  ];
  renderStrip(items);
  expect(screen.getByRole('button', { name: 'Afficher Menu du jour' })).toBeVisible();
  expect(screen.getByText('Playlist insérée · 2 média(s) · contenu verrouillé')).toBeVisible();
  expect(screen.queryByLabelText(/Durée de/)).toBeNull();
});

it('adds a media from the library shelf and offers removal for the ones already used', () => {
  const { onAddMedia, onItemsChange } = renderStrip([entry('1', 'a', 10)]);
  fireEvent.click(screen.getByRole('button', { name: 'Ajouter Vidéo C à la playlist' }));
  expect(onAddMedia).toHaveBeenCalledWith('c');
  fireEvent.click(screen.getByRole('button', { name: 'Retirer Photo A de la playlist' }));
  expect(onItemsChange).toHaveBeenCalledWith([]);
});

it('asks for media when the playlist has no frame yet', () => {
  renderStrip([]);
  expect(screen.getByText(/Cette playlist est vide/)).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Déplacer après' })).toBeNull();
});
