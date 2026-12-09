-- Run through the privileged database tool, or psql with a service/admin connection; the sandbox role cannot execute this service-only RPC.
-- Fixtures and all writes roll back; no live account/media/player is touched.
BEGIN;
DO $$
DECLARE owner_id uuid:=gen_random_uuid(); target_id uuid:=gen_random_uuid(); other_id uuid:=gen_random_uuid(); homonym_id uuid:=gen_random_uuid(); token_hash text:=md5(gen_random_uuid()::text)||md5(gen_random_uuid()::text); result jsonb; baseline jsonb; current_rows jsonb;
BEGIN
 INSERT INTO public.playlists(id,user_id,name,ticker) VALUES
 (target_id,owner_id,'Promotions Founty','{"text":"Initial","enabled":true,"seconds":45,"mode":"loop"}'),
 (other_id,owner_id,'Autre playlist','{"text":"Autre","enabled":true}'),
 (homonym_id,owner_id,'Promotions Founty','{"text":"Homonyme hors périmètre","enabled":true}');
 INSERT INTO public.playlist_ticker_keys(playlist_id,owner_id,token_hash) VALUES(target_id,owner_id,token_hash);
 result:=public.set_playlist_ticker_target(token_hash,'Ancien appel',NULL);
 IF result->>'status'<>'200' OR result->>'playlist_name'<>'Promotions Founty' OR (SELECT ticker->>'text' FROM public.playlists WHERE id=target_id)<>'Ancien appel' THEN RAISE EXCEPTION 'default target regression'; END IF;
 result:=public.set_playlist_ticker_target(token_hash,'Café offert aujourd’hui',true,'  Promotions Founty  ');
 IF result->>'status'<>'200' OR (SELECT ticker FROM public.playlists WHERE id=target_id)<>'{"text":"Café offert aujourd’hui","enabled":true,"seconds":45,"mode":"loop"}'::jsonb THEN RAISE EXCEPTION 'named update failed'; END IF;
 IF (SELECT ticker->>'text' FROM public.playlists WHERE id=other_id)<>'Autre' OR (SELECT ticker->>'text' FROM public.playlists WHERE id=homonym_id)<>'Homonyme hors périmètre' THEN RAISE EXCEPTION 'scope broadened'; END IF;
 SELECT jsonb_agg(to_jsonb(p) ORDER BY p.id) INTO baseline FROM public.playlists p WHERE user_id=owner_id;
 result:=public.set_playlist_ticker_target(token_hash,'Refused',false,'Autre playlist'); IF result->>'status'<>'404' THEN RAISE EXCEPTION 'owner scope broadened'; END IF;
 result:=public.set_playlist_ticker_target(token_hash,'Refused',false,'Missing'); IF result->>'status'<>'404' THEN RAISE EXCEPTION 'missing name not rejected'; END IF;
 result:=public.set_playlist_ticker_target(token_hash,'Refused',false,'promotions founty'); IF result->>'status'<>'404' THEN RAISE EXCEPTION 'name comparison not exact'; END IF;
 result:=public.set_playlist_ticker_target(token_hash,'Refused',false,' '); IF result->>'status'<>'400' THEN RAISE EXCEPTION 'empty name not rejected'; END IF;
 result:=public.set_playlist_ticker_target(md5(gen_random_uuid()::text)||md5(gen_random_uuid()::text),'Refused',false,'Promotions Founty'); IF result->>'status'<>'401' THEN RAISE EXCEPTION 'bad key not rejected'; END IF;
 SELECT jsonb_agg(to_jsonb(p) ORDER BY p.id) INTO current_rows FROM public.playlists p WHERE user_id=owner_id;
 IF baseline<>current_rows THEN RAISE EXCEPTION 'rejected request changed playlists'; END IF;
 result:=public.set_playlist_ticker_target(token_hash,'Texte désactivé',false,'Promotions Founty');
 IF result->>'status'<>'200' OR (SELECT ticker->>'enabled' FROM public.playlists WHERE id=target_id)<>'false' OR (SELECT ticker->>'enabled' FROM public.playlists WHERE id=other_id)<>'true' OR (SELECT ticker->>'enabled' FROM public.playlists WHERE id=homonym_id)<>'true' THEN RAISE EXCEPTION 'disable isolation failed'; END IF;
 -- UNIQUE(token_hash) and the playlist_id binding make two AUTHORIZED names impossible today.
 -- Homonyms outside that scope must not trigger 409 or allow updates; HTTP 409 is tested separately.
 RAISE NOTICE 'Ticker transactional rules passed';
END $$;
ROLLBACK;
