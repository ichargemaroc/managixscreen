CREATE OR REPLACE FUNCTION public.plan_request_create(p_plan uuid, p_note text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE uid uuid := auth.uid(); r public.plan_requests; p public.billing_plans; prof public.profiles;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;
  IF p_note IS NOT NULL AND char_length(btrim(p_note)) NOT BETWEEN 1 AND 1000 THEN RAISE EXCEPTION 'INVALID_NOTE'; END IF;
  SELECT * INTO p FROM public.billing_plans WHERE id = p_plan AND published;
  IF NOT FOUND THEN RAISE EXCEPTION 'UNKNOWN_PLAN'; END IF;
  IF EXISTS (SELECT 1 FROM public.plan_requests WHERE user_id = uid AND status = 'pending') THEN RAISE EXCEPTION 'PLAN_REQUEST_PENDING'; END IF;
  INSERT INTO public.plan_requests(user_id, plan_id, note)
    VALUES (uid, p_plan, NULLIF(btrim(coalesce(p_note, '')), ''))
    RETURNING * INTO r;
  SELECT * INTO prof FROM public.profiles WHERE id = uid;
  RETURN jsonb_build_object(
    'id', r.id,
    'status', r.status,
    'created_at', r.created_at,
    'note', r.note,
    'plan_name', p.name,
    'plan_capacity', p.capacity,
    'plan_amount', p.monthly_amount,
    'currency', (SELECT currency FROM public.billing_settings WHERE id),
    'email', prof.email,
    'full_name', prof.full_name,
    'org_name', prof.org_name);
END
$fn$;
REVOKE EXECUTE ON FUNCTION public.plan_request_create(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.plan_request_create(uuid, text) TO authenticated, service_role;