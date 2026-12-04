ALTER TABLE public.groups ADD COLUMN pix_key text NOT NULL DEFAULT '';

CREATE TABLE public.monthly_fees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('monthly','match')),
  month text NOT NULL DEFAULT '',
  match_id uuid REFERENCES public.matches(id) ON DELETE CASCADE,
  description text NOT NULL DEFAULT '',
  total_amount numeric(10,2) NOT NULL CHECK (total_amount > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.fee_charges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fee_id uuid NOT NULL REFERENCES public.monthly_fees(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  amount numeric(10,2) NOT NULL CHECK (amount >= 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','awaiting','paid')),
  method text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (fee_id, member_id)
);
CREATE TABLE public.group_fund (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  title text NOT NULL,
  target numeric(10,2) NOT NULL CHECK (target > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.group_fund_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fund_id uuid NOT NULL REFERENCES public.group_fund(id) ON DELETE CASCADE,
  member_id uuid REFERENCES public.members(id) ON DELETE SET NULL,
  kind text NOT NULL CHECK (kind IN ('in','out')),
  amount numeric(10,2) NOT NULL CHECK (amount > 0),
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'awaiting' CHECK (status IN ('awaiting','confirmed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.monthly_fees, public.fee_charges, public.group_fund, public.group_fund_entries TO authenticated;
GRANT ALL ON public.monthly_fees, public.fee_charges, public.group_fund, public.group_fund_entries TO service_role;
ALTER TABLE public.monthly_fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_charges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_fund ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_fund_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY member_fees ON public.monthly_fees FOR SELECT TO authenticated USING (public.is_group_member(group_id));
CREATE POLICY member_charges ON public.fee_charges FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.monthly_fees f WHERE f.id = fee_id AND public.is_group_member(f.group_id)));
CREATE POLICY member_funds ON public.group_fund FOR SELECT TO authenticated USING (public.is_group_member(group_id));
CREATE POLICY member_entries ON public.group_fund_entries FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.group_fund f WHERE f.id = fund_id AND public.is_group_member(f.group_id)));

CREATE FUNCTION public.set_pix_key(p_group uuid, p_key text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_group_admin(p_group) THEN RAISE EXCEPTION 'Apenas o organizador pode configurar o Pix'; END IF;
  UPDATE public.groups SET pix_key = trim(p_key) WHERE id = p_group;
END $$;

CREATE FUNCTION public.create_monthly_fee(p_group uuid, p_month text, p_total numeric) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id uuid; v_n int; v_share numeric;
BEGIN
  IF NOT public.is_group_admin(p_group) THEN RAISE EXCEPTION 'Apenas o organizador pode lançar o rateio'; END IF;
  IF p_month !~ '^\d{4}-\d{2}$' THEN RAISE EXCEPTION 'Mês inválido'; END IF;
  IF p_total IS NULL OR p_total <= 0 THEN RAISE EXCEPTION 'Informe um valor maior que zero'; END IF;
  IF EXISTS (SELECT 1 FROM public.monthly_fees WHERE group_id = p_group AND kind = 'monthly' AND month = p_month) THEN RAISE EXCEPTION 'O rateio deste mês já foi lançado'; END IF;
  SELECT count(*) INTO v_n FROM public.members WHERE group_id = p_group AND player_type = 'Mensalista';
  IF v_n = 0 THEN RAISE EXCEPTION 'Nenhum mensalista no grupo'; END IF;
  v_share := round(p_total / v_n, 2);
  INSERT INTO public.monthly_fees (group_id, kind, month, description, total_amount) VALUES (p_group, 'monthly', p_month, 'Quadra ' || p_month, p_total) RETURNING id INTO v_id;
  INSERT INTO public.fee_charges (fee_id, member_id, amount) SELECT v_id, id, v_share FROM public.members WHERE group_id = p_group AND player_type = 'Mensalista';
  RETURN v_id;
END $$;

CREATE FUNCTION public.create_match_fee(p_match uuid, p_amount numeric) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id uuid; v_group uuid; v_n int;
BEGIN
  SELECT group_id INTO v_group FROM public.matches WHERE id = p_match;
  IF v_group IS NULL OR NOT public.is_group_admin(v_group) THEN RAISE EXCEPTION 'Apenas o organizador pode cobrar a partida'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN RAISE EXCEPTION 'Informe um valor maior que zero'; END IF;
  IF EXISTS (SELECT 1 FROM public.monthly_fees WHERE match_id = p_match) THEN RAISE EXCEPTION 'Esta partida já foi cobrada'; END IF;
  SELECT count(*) INTO v_n FROM public.presence a JOIN public.members m ON m.id = a.member_id WHERE a.match_id = p_match AND a.status = 'confirmed' AND m.player_type = 'Avulso';
  IF v_n = 0 THEN RAISE EXCEPTION 'Nenhum avulso confirmado nesta partida'; END IF;
  INSERT INTO public.monthly_fees (group_id, kind, match_id, description, total_amount) VALUES (v_group, 'match', p_match, 'Avulso da partida', p_amount * v_n) RETURNING id INTO v_id;
  INSERT INTO public.fee_charges (fee_id, member_id, amount) SELECT v_id, a.member_id, round(p_amount, 2) FROM public.presence a JOIN public.members m ON m.id = a.member_id WHERE a.match_id = p_match AND a.status = 'confirmed' AND m.player_type = 'Avulso';
  RETURN v_id;
END $$;

CREATE FUNCTION public.report_fee_payment(p_charge uuid, p_method text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.fee_charges c SET status = 'awaiting', method = p_method, updated_at = now()
  FROM public.members m WHERE c.id = p_charge AND m.id = c.member_id AND m.user_id = auth.uid() AND c.status = 'pending';
  IF NOT FOUND THEN RAISE EXCEPTION 'Cobrança não encontrada ou já informada'; END IF;
END $$;

CREATE FUNCTION public.confirm_fee_payment(p_charge uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.fee_charges c SET status = 'paid', updated_at = now() FROM public.monthly_fees f
  WHERE c.id = p_charge AND f.id = c.fee_id AND public.is_group_admin(f.group_id);
  IF NOT FOUND THEN RAISE EXCEPTION 'Apenas o organizador pode confirmar pagamentos'; END IF;
END $$;

CREATE FUNCTION public.create_fund(p_group uuid, p_title text, p_target numeric) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id uuid;
BEGIN
  IF NOT public.is_group_admin(p_group) THEN RAISE EXCEPTION 'Apenas o organizador pode criar caixinhas'; END IF;
  IF length(trim(p_title)) < 3 OR p_target IS NULL OR p_target <= 0 THEN RAISE EXCEPTION 'Informe nome e meta válidos'; END IF;
  INSERT INTO public.group_fund (group_id, title, target) VALUES (p_group, trim(p_title), p_target) RETURNING id INTO v_id;
  RETURN v_id;
END $$;

CREATE FUNCTION public.contribute_fund(p_fund uuid, p_amount numeric) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_member uuid;
BEGIN
  SELECT m.id INTO v_member FROM public.group_fund f JOIN public.members m ON m.group_id = f.group_id AND m.user_id = auth.uid() WHERE f.id = p_fund;
  IF v_member IS NULL THEN RAISE EXCEPTION 'Você não participa deste grupo'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN RAISE EXCEPTION 'Informe um valor maior que zero'; END IF;
  INSERT INTO public.group_fund_entries (fund_id, member_id, kind, amount, description, status) VALUES (p_fund, v_member, 'in', round(p_amount, 2), 'Contribuição', 'awaiting');
END $$;

CREATE FUNCTION public.confirm_fund_entry(p_entry uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.group_fund_entries e SET status = 'confirmed' FROM public.group_fund f
  WHERE e.id = p_entry AND f.id = e.fund_id AND public.is_group_admin(f.group_id);
  IF NOT FOUND THEN RAISE EXCEPTION 'Apenas o organizador pode confirmar contribuições'; END IF;
END $$;

CREATE FUNCTION public.fund_expense(p_fund uuid, p_amount numeric, p_description text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.group_fund WHERE id = p_fund AND public.is_group_admin(group_id)) THEN RAISE EXCEPTION 'Apenas o organizador pode lançar gastos'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 OR length(trim(p_description)) < 3 THEN RAISE EXCEPTION 'Informe valor e descrição do gasto'; END IF;
  INSERT INTO public.group_fund_entries (fund_id, kind, amount, description, status) VALUES (p_fund, 'out', round(p_amount, 2), trim(p_description), 'confirmed');
END $$;

REVOKE EXECUTE ON FUNCTION public.set_pix_key, public.create_monthly_fee, public.create_match_fee, public.report_fee_payment, public.confirm_fee_payment, public.create_fund, public.contribute_fund, public.confirm_fund_entry, public.fund_expense FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_pix_key, public.create_monthly_fee, public.create_match_fee, public.report_fee_payment, public.confirm_fee_payment, public.create_fund, public.contribute_fund, public.confirm_fund_entry, public.fund_expense TO authenticated;