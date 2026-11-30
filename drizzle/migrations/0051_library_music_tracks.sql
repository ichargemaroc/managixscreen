ALTER TABLE public.media DROP CONSTRAINT media_type_check;
ALTER TABLE public.media ADD CONSTRAINT media_type_check CHECK (type IN ('image','video','webpage','audio'));

CREATE TABLE public.playlist_music_tracks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  playlist_id uuid NOT NULL REFERENCES public.playlists(id) ON DELETE CASCADE,
  media_id uuid NOT NULL REFERENCES public.media(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (playlist_id, media_id)
);
CREATE INDEX playlist_music_tracks_media_idx ON public.playlist_music_tracks(media_id);
CREATE INDEX playlist_music_tracks_user_idx ON public.playlist_music_tracks(user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.playlist_music_tracks TO authenticated;
GRANT ALL ON public.playlist_music_tracks TO service_role;
ALTER TABLE public.playlist_music_tracks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages playlist music tracks" ON public.playlist_music_tracks FOR ALL TO authenticated
USING (user_id = (select auth.uid()))
WITH CHECK (user_id = (select auth.uid())
  AND EXISTS (SELECT 1 FROM public.playlists p WHERE p.id = playlist_id AND p.user_id = (select auth.uid()))
  AND EXISTS (SELECT 1 FROM public.media m WHERE m.id = media_id AND m.user_id = (select auth.uid()) AND m.type = 'audio'));

CREATE OR REPLACE FUNCTION public.reject_audio_playlist_item() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.media WHERE id = NEW.media_id AND type = 'audio') THEN
    RAISE EXCEPTION 'Audio media belong to playlist music, not visual items';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER reject_audio_playlist_item BEFORE INSERT OR UPDATE OF media_id ON public.playlist_items
FOR EACH ROW EXECUTE FUNCTION public.reject_audio_playlist_item();

CREATE OR REPLACE FUNCTION public.touch_playlist_music_tracks() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.playlists SET updated_at = now() WHERE id = COALESCE(NEW.playlist_id, OLD.playlist_id);
  RETURN NULL;
END $$;
CREATE TRIGGER touch_playlist_music_tracks AFTER INSERT OR UPDATE OR DELETE ON public.playlist_music_tracks
FOR EACH ROW EXECUTE FUNCTION public.touch_playlist_music_tracks();