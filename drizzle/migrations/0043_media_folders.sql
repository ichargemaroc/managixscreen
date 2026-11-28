CREATE TABLE public.media_folders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 80),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, name)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media_folders TO authenticated;
GRANT ALL ON public.media_folders TO service_role;
ALTER TABLE public.media_folders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read folders" ON public.media_folders FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Owners create folders" ON public.media_folders FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners update folders" ON public.media_folders FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners delete folders" ON public.media_folders FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);
ALTER TABLE public.media ADD COLUMN IF NOT EXISTS folder_id uuid REFERENCES public.media_folders(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS media_folder_id_idx ON public.media(folder_id);
CREATE OR REPLACE FUNCTION public.check_media_folder_owner() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NEW.folder_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.media_folders f WHERE f.id = NEW.folder_id AND f.user_id = NEW.user_id) THEN
    RAISE EXCEPTION 'Dossier invalide';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER check_media_folder_owner BEFORE INSERT OR UPDATE OF folder_id ON public.media FOR EACH ROW EXECUTE FUNCTION public.check_media_folder_owner();