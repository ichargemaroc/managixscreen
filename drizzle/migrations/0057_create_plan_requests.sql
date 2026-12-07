CREATE TABLE public.plan_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  plan_id uuid NOT NULL REFERENCES public.billing_plans(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','contacted','activated','declined')),
  note text CHECK (note IS NULL OR char_length(note) BETWEEN 1 AND 1000),
  handled_by uuid,
  handled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX plan_requests_one_pending_per_user ON public.plan_requests (user_id) WHERE status = 'pending';
GRANT ALL ON public.plan_requests TO service_role;
ALTER TABLE public.plan_requests ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.plan_request_create(p_plan uuid, p_note text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE uid uuid := auth.uid(); r public.plan_requests; p public.billing_plans;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;
  IF p_note IS NOT NULL AND char_length(btrim(p_note)) NOT BETWEEN 1 AND 1000 THEN RAISE EXCEPTION 'INVALID_NOTE'; END IF;
  SELECT * INTO p FROM public.billing_plans WHERE id = p_plan AND published;
  IF NOT FOUND THEN RAISE EXCEPTION 'UNKNOWN_PLAN'; END IF;
  IF EXISTS (SELECT 1 FROM public.plan_requests WHERE user_id = uid AND status = 'pending') THEN RAISE EXCEPTION 'PLAN_REQUEST_PENDING'; END IF;
  INSERT INTO public.plan_requests(user_id, plan_id, note)
    VALUES (uid, p_plan, NULLIF(btrim(coalesce(p_note, '')), ''))
    RETURNING * INTO r;
  RETURN jsonb_build_object('id', r.id, 'status', r.status, 'created_at', r.created_at);
END
$fn$;

CREATE OR REPLACE FUNCTION public.plan_request_my()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE r public.plan_requests; p public.billing_plans;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;
  SELECT * INTO p FROM public.billing_plans WHERE id = (SELECT plan_id FROM public.plan_requests WHERE user_id = auth.uid() ORDER BY created_at DESC LIMIT 1);
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT * INTO r FROM public.plan_requests WHERE user_id = auth.uid() ORDER BY created_at DESC LIMIT 1;
  RETURN jsonb_build_object('id', r.id, 'status', r.status, 'note', r.note, 'created_at', r.created_at, 'handled_at', r.handled_at, 'plan_name', p.name, 'plan_capacity', p.capacity);
END
$fn$;

CREATE OR REPLACE FUNCTION public.plan_requests_list(p_page integer DEFAULT 0)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF p_page < 0 OR p_page > 100000 THEN RAISE EXCEPTION 'Invalid page'; END IF;
  RETURN jsonb_build_object(
    'requests', COALESCE((SELECT jsonb_agg(t) FROM (SELECT r.id, r.user_id, r.plan_id, r.status, r.note, r.created_at, r.handled_at, p.name AS plan_name, p.capacity AS plan_capacity, p.monthly_amount AS plan_amount, prof.email, prof.full_name, prof.org_name FROM public.plan_requests r JOIN public.billing_plans p ON p.id = r.plan_id LEFT JOIN public.profiles prof ON prof.id = r.user_id ORDER BY (r.status = 'pending') DESC, r.created_at DESC LIMIT 25 OFFSET p_page * 25) t), '[]'::jsonb),
    'total', (SELECT count(*) FROM public.plan_requests),
    'pending', (SELECT count(*) FROM public.plan_requests WHERE status = 'pending'));
END
$fn$;

CREATE OR REPLACE FUNCTION public.plan_request_handle(p_id uuid, p_action text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE r public.plan_requests;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF p_action NOT IN ('contacted','declined','activated') THEN RAISE EXCEPTION 'Invalid action'; END IF;
  SELECT * INTO r FROM public.plan_requests WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unknown request'; END IF;
  IF r.status IN ('activated','declined') THEN RAISE EXCEPTION 'REQUEST_CLOSED'; END IF;
  IF p_action = 'activated' THEN PERFORM public.billing_admin_access(r.user_id, 'trial_plan', r.plan_id); END IF;
  UPDATE public.plan_requests SET status = p_action, handled_by = auth.uid(), handled_at = now() WHERE id = p_id;
END
$fn$;

REVOKE EXECUTE ON FUNCTION public.plan_request_create(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.plan_request_create(uuid, text) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.plan_request_my() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.plan_request_my() TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.plan_requests_list(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.plan_requests_list(integer) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.plan_request_handle(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.plan_request_handle(uuid, text) TO authenticated, service_role;