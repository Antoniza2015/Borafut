-- 1. Perfil de Jogador Avulso (dados para quem busca peladas)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_avulso boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT 'Santos',
  ADD COLUMN IF NOT EXISTS neighborhood text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS preferred_position text NOT NULL DEFAULT 'Meio-Campo'
    CHECK (preferred_position IN ('Goleiro', 'Defensor', 'Meio-Campo', 'Atacante')),
  ADD COLUMN IF NOT EXISTS skill_level integer NOT NULL DEFAULT 3
    CHECK (skill_level BETWEEN 1 AND 5),
  ADD COLUMN IF NOT EXISTS phone text NOT NULL DEFAULT '';

-- 2. Vagas abertas para avulsos externos na partida
ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS public_avulsos boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS avulso_fee numeric(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT 'Santos';

-- Permite que qualquer usuário logado veja partidas abertas ao público (vitrine de avulsos)
DROP POLICY IF EXISTS visible_matches ON public.matches;
CREATE POLICY visible_matches ON public.matches FOR SELECT USING (
  public.is_group_member(group_id)
  OR EXISTS (SELECT 1 FROM public.groups g WHERE g.id = group_id AND g.is_demo)
  OR (status = 'open' AND public_avulsos = true)
);

-- Permite ver o nome do grupo na vitrine de peladas abertas
DROP POLICY IF EXISTS visible_groups ON public.groups;
CREATE POLICY visible_groups ON public.groups FOR SELECT USING (
  is_demo
  OR public.is_group_member(id)
  OR EXISTS (
    SELECT 1 FROM public.matches m
    WHERE m.group_id = id AND m.status = 'open' AND m.public_avulsos = true
  )
);

-- 3. Função para o organizador adicionar convidado de fora direto na partida
CREATE OR REPLACE FUNCTION public.add_guest_to_match(
  p_game uuid,
  p_nickname text,
  p_position text,
  p_level integer DEFAULT 3
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_group uuid;
  v_member_id uuid;
BEGIN
  SELECT group_id INTO v_group FROM public.matches WHERE id = p_game AND status = 'open';
  IF v_group IS NULL OR NOT public.is_group_admin(v_group) THEN
    RAISE EXCEPTION 'Apenas o organizador pode adicionar convidados em partidas abertas';
  END IF;

  IF length(trim(p_nickname)) < 2 THEN
    RAISE EXCEPTION 'Informe o nome do convidado';
  END IF;

  -- Cria o membro sem user_id (convidado avulso do grupo)
  INSERT INTO public.members (group_id, user_id, nickname, playing_position, player_type, initial_level)
  VALUES (v_group, NULL, trim(p_nickname) || ' (Conv.)', p_position, 'Avulso', p_level)
  RETURNING id INTO v_member_id;

  -- Já confirma na lista de presença da partida
  INSERT INTO public.attendance (match_id, member_id, entry_type)
  VALUES (p_game, v_member_id, 'Avulso');

  RETURN v_member_id;
END;
$$;

-- 4. Função para o organizador configurar se a partida aceita avulsos na vitrine pública
CREATE OR REPLACE FUNCTION public.set_match_public_avulsos(
  p_game uuid,
  p_public boolean,
  p_fee numeric DEFAULT 0,
  p_city text DEFAULT 'Santos'
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_group uuid;
BEGIN
  SELECT group_id INTO v_group FROM public.matches WHERE id = p_game;
  IF NOT public.is_group_admin(v_group) THEN
    RAISE EXCEPTION 'Somente o organizador';
  END IF;

  UPDATE public.matches
  SET public_avulsos = p_public,
      general_open = CASE WHEN p_public THEN true ELSE general_open END,
      avulso_fee = COALESCE(p_fee, 0),
      city = COALESCE(NULLIF(trim(p_city), ''), 'Santos')
  WHERE id = p_game AND status = 'open';
END;
$$;

-- 5. Função para Jogador Avulso entrar em uma pelada aberta da vitrine
CREATE OR REPLACE FUNCTION public.join_open_match_as_avulso(p_game uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_match public.matches;
  v_profile public.profiles;
  v_member_id uuid;
  v_status text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Faça login para entrar na pelada';
  END IF;

  SELECT * INTO v_match FROM public.matches WHERE id = p_game FOR UPDATE;
  IF v_match.id IS NULL OR v_match.status <> 'open' OR NOT v_match.public_avulsos THEN
    RAISE EXCEPTION 'Esta pelada não está aberta para avulsos';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = auth.uid();

  -- Garante vínculo mínimo no grupo como jogador avulso se ainda não fizer parte
  INSERT INTO public.group_roles (group_id, user_id, role)
  VALUES (v_match.group_id, auth.uid(), 'player')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.members (group_id, user_id, nickname, playing_position, player_type, initial_level)
  VALUES (
    v_match.group_id,
    auth.uid(),
    COALESCE(NULLIF(trim(v_profile.display_name), ''), 'Avulso'),
    COALESCE(v_profile.preferred_position, 'Meio-Campo'),
    'Avulso',
    COALESCE(v_profile.skill_level, 3)
  )
  ON CONFLICT (group_id, user_id) DO UPDATE
    SET nickname = EXCLUDED.nickname
  RETURNING id INTO v_member_id;

  -- Insere na lista de presença
  INSERT INTO public.attendance (match_id, member_id, entry_type)
  VALUES (p_game, v_member_id, 'Avulso')
  ON CONFLICT DO NOTHING;

  SELECT status INTO v_status FROM public.presence WHERE match_id = p_game AND member_id = v_member_id;
  RETURN v_status;
END;
$$;

-- 6. View pública das peladas abertas com contagem de vagas restantes
CREATE OR REPLACE VIEW public.open_avulso_matches WITH (security_invoker = true) AS
SELECT
  m.id,
  m.group_id,
  g.name AS group_name,
  m.starts_at,
  m.venue,
  m.address,
  m.city,
  m.avulso_fee,
  m.line_limit,
  m.keeper_limit,
  (SELECT count(*) FROM public.presence p JOIN public.members mb ON mb.id = p.member_id
   WHERE p.match_id = m.id AND p.status = 'confirmed' AND mb.playing_position <> 'Goleiro') AS confirmed_line,
  (SELECT count(*) FROM public.presence p JOIN public.members mb ON mb.id = p.member_id
   WHERE p.match_id = m.id AND p.status = 'confirmed' AND mb.playing_position = 'Goleiro') AS confirmed_keepers
FROM public.matches m
JOIN public.groups g ON g.id = m.group_id
WHERE m.status = 'open'
  AND m.public_avulsos = true
  AND m.starts_at > now();

GRANT SELECT ON public.open_avulso_matches TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.add_guest_to_match(uuid, text, text, integer),
  public.set_match_public_avulsos(uuid, boolean, numeric, text),
  public.join_open_match_as_avulso(uuid) TO authenticated;