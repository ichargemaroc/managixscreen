CREATE TABLE public.invoice_numbering (
 id boolean PRIMARY KEY DEFAULT true CHECK (id),
 prefix text CHECK (prefix IS NULL OR prefix ~ '^[A-Za-z0-9/-]{1,40}$'),
 next_number bigint NOT NULL DEFAULT 1 CHECK (next_number BETWEEN 1 AND 999999999),
 padding integer NOT NULL DEFAULT 6 CHECK (padding BETWEEN 1 AND 9)
);
GRANT SELECT ON public.invoice_numbering TO authenticated;
GRANT ALL ON public.invoice_numbering TO service_role;
ALTER TABLE public.invoice_numbering ENABLE ROW LEVEL SECURITY;
CREATE POLICY invoice_numbering_admin_read ON public.invoice_numbering FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
INSERT INTO public.invoice_numbering(id) VALUES (true);

CREATE TABLE public.billing_invoices (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 request_id uuid NOT NULL UNIQUE REFERENCES public.plan_requests(id) ON DELETE RESTRICT,
 user_id uuid NOT NULL,
 number text NOT NULL UNIQUE,
 issued_at timestamptz NOT NULL DEFAULT now(),
 due_date date NOT NULL,
 client_name text NOT NULL CHECK (char_length(client_name) BETWEEN 1 AND 160),
 client_address text NOT NULL CHECK (char_length(client_address) BETWEEN 1 AND 500),
 client_ice text CHECK (client_ice IS NULL OR client_ice ~ '^[0-9]{15}$'),
 plan_name text NOT NULL,
 plan_capacity integer NOT NULL,
 billing_interval text NOT NULL CHECK (billing_interval IN ('month','year')),
 currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
 net_amount bigint NOT NULL CHECK (net_amount BETWEEN 0 AND 1000000000000),
 tax_rate numeric NOT NULL CHECK (tax_rate = 20),
 tax_amount bigint NOT NULL CHECK (tax_amount = round(net_amount * tax_rate / 100)),
 total_amount bigint NOT NULL CHECK (total_amount = net_amount + tax_amount),
 discount_percent numeric NOT NULL DEFAULT 0 CHECK (discount_percent BETWEEN 0 AND 100),
 seller jsonb NOT NULL CHECK (jsonb_typeof(seller) = 'object'),
 bank jsonb NOT NULL CHECK (jsonb_typeof(bank) = 'object'),
 issued_by uuid NOT NULL
);
GRANT SELECT ON public.billing_invoices TO authenticated;
GRANT ALL ON public.billing_invoices TO service_role;
ALTER TABLE public.billing_invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY invoice_read ON public.billing_invoices FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE INDEX billing_invoices_user_date ON public.billing_invoices(user_id, issued_at DESC);

CREATE FUNCTION public.billing_invoice_quote(p_request uuid, p_interval text DEFAULT 'month') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $fn$
DECLARE r public.plan_requests; p public.billing_plans; q jsonb;
BEGIN
 IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 SELECT * INTO r FROM public.plan_requests WHERE id = p_request;
 IF NOT FOUND OR r.status = 'declined' THEN RAISE EXCEPTION 'INVOICE_REQUEST_INVALID'; END IF;
 SELECT * INTO p FROM public.billing_plans WHERE id = r.plan_id;
 q := public.billing_launch_quote(r.user_id, r.plan_id, p_interval);
 RETURN q || jsonb_build_object('plan_name', p.name, 'plan_capacity', p.capacity, 'numbering_ready', EXISTS(SELECT 1 FROM public.invoice_numbering WHERE id AND prefix IS NOT NULL));
END $fn$;
REVOKE EXECUTE ON FUNCTION public.billing_invoice_quote(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.billing_invoice_quote(uuid,text) TO authenticated, service_role;

CREATE FUNCTION public.billing_invoice_issue(p_request uuid, p_interval text, p_name text, p_address text, p_ice text, p_due date, p_expected bigint, p_seller jsonb, p_bank jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $fn$
DECLARE r public.plan_requests; p public.billing_plans; q jsonb; i public.billing_invoices; n public.invoice_numbering; a bigint;
BEGIN
 IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 SELECT * INTO r FROM public.plan_requests WHERE id = p_request FOR UPDATE;
 IF NOT FOUND OR r.status = 'declined' THEN RAISE EXCEPTION 'INVOICE_REQUEST_INVALID'; END IF;
 SELECT * INTO i FROM public.billing_invoices WHERE request_id = p_request;
 IF FOUND THEN RETURN to_jsonb(i); END IF;
 IF p_name IS NULL OR char_length(btrim(p_name)) NOT BETWEEN 1 AND 160 OR p_address IS NULL OR char_length(btrim(p_address)) NOT BETWEEN 1 AND 500 OR (NULLIF(btrim(p_ice),'') IS NOT NULL AND btrim(p_ice) !~ '^[0-9]{15}$') OR p_due IS NULL OR p_due < CURRENT_DATE THEN RAISE EXCEPTION 'INVOICE_DETAILS_INVALID'; END IF;
 IF p_seller IS NULL OR jsonb_typeof(p_seller) <> 'object' OR NOT (p_seller ?& ARRAY['name','address','rc','if','ice']) OR p_bank IS NULL OR jsonb_typeof(p_bank) <> 'object' OR NOT (p_bank ?& ARRAY['holder','bank','bankCode','cityCode','account','ribKey','swift']) THEN RAISE EXCEPTION 'INVOICE_DETAILS_INVALID'; END IF;
 PERFORM 1 FROM public.subscriptions WHERE user_id = r.user_id FOR UPDATE;
 SELECT * INTO p FROM public.billing_plans WHERE id = r.plan_id FOR SHARE;
 PERFORM 1 FROM public.billing_settings WHERE id FOR SHARE;
 q := public.billing_launch_quote(r.user_id, r.plan_id, p_interval);
 a := (q->>'amount')::bigint;
 IF a IS NULL OR a <> p_expected OR a > 1000000000000 OR q->>'currency' IS NULL THEN RAISE EXCEPTION 'INVOICE_PRICE_CHANGED'; END IF;
 SELECT * INTO n FROM public.invoice_numbering WHERE id FOR UPDATE;
 IF NOT FOUND OR n.prefix IS NULL THEN RAISE EXCEPTION 'INVOICE_NUMBERING_REQUIRED'; END IF;
 INSERT INTO public.billing_invoices(request_id,user_id,number,due_date,client_name,client_address,client_ice,plan_name,plan_capacity,billing_interval,currency,net_amount,tax_rate,tax_amount,total_amount,discount_percent,seller,bank,issued_by)
 VALUES(r.id,r.user_id,n.prefix || lpad(n.next_number::text,greatest(n.padding,length(n.next_number::text)),'0'),p_due,btrim(p_name),btrim(p_address),NULLIF(btrim(p_ice),''),p.name,p.capacity,p_interval,q->>'currency',a,20,round(a*20::numeric/100),a+round(a*20::numeric/100),COALESCE((q->>'founder_discount_percent')::numeric,0),p_seller,p_bank,auth.uid()) RETURNING * INTO i;
 UPDATE public.invoice_numbering SET next_number = next_number + 1 WHERE id;
 RETURN to_jsonb(i);
END $fn$;
REVOKE EXECUTE ON FUNCTION public.billing_invoice_issue(uuid,text,text,text,text,date,bigint,jsonb,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.billing_invoice_issue(uuid,text,text,text,text,date,bigint,jsonb,jsonb) TO authenticated, service_role;