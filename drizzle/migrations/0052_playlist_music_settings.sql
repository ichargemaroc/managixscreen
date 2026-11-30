ALTER TABLE public.playlists
  ADD COLUMN IF NOT EXISTS music_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS music_volume integer NOT NULL DEFAULT 50,
  ADD COLUMN IF NOT EXISTS music_pause_on_video boolean NOT NULL DEFAULT true;
UPDATE public.playlists p SET music_enabled = m.enabled, music_volume = m.volume, music_pause_on_video = m.pause_on_video
  FROM public.playlist_music m WHERE m.playlist_id = p.id;
ALTER TABLE public.playlists ADD CONSTRAINT playlists_music_volume_range CHECK (music_volume BETWEEN 0 AND 100);