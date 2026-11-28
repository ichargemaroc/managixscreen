ALTER TABLE public.playlists ADD COLUMN screen_id uuid REFERENCES public.screens(id) ON DELETE CASCADE;
CREATE UNIQUE INDEX playlists_screen_id_key ON public.playlists(screen_id) WHERE screen_id IS NOT NULL;
UPDATE public.playlists p SET screen_id = s.id
FROM public.screens s
WHERE s.playlist_id = p.id AND s.user_id = p.user_id AND p.name = 'Playlist ' || s.name
  AND NOT EXISTS (SELECT 1 FROM public.groups g WHERE g.playlist_id = p.id)
  AND NOT EXISTS (SELECT 1 FROM public.screens o WHERE o.playlist_id = p.id AND o.id <> s.id);
CREATE OR REPLACE FUNCTION public.validate_playlist_screen_owner() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.screen_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.screens WHERE id = NEW.screen_id AND user_id = NEW.user_id) THEN
    RAISE EXCEPTION 'INVALID_PLAYLIST_SCREEN';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER validate_playlist_screen_owner BEFORE INSERT OR UPDATE OF screen_id, user_id ON public.playlists FOR EACH ROW EXECUTE FUNCTION public.validate_playlist_screen_owner();