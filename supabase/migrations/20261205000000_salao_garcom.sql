-- Salão com garçom no celular + pedido fechado no cardápio (05/12/2026, Pepi Burguer).
--
-- Tudo aditivo: colunas novas com default igual ao de hoje, tabela nova.
-- Nenhuma loja existente muda de comportamento (garcom_enabled = false).
--
-- 1. delivery_menu.grupos: opções com preço próprio (queijo, porções extras).
-- 2. fn_preco_item: o preço de um item sai daqui, no banco, para o garçom e o site.
-- 3. mesa_pedidos: cada pedido que o garçom lança; a conta da mesa é a soma
--    dos pedidos ainda abertos. Cai em tempo real no PDV, que imprime a comanda.
-- 4. fn_lancar_mesa / fn_fechar_mesa: lançar e fechar a conta pelo celular;
--    fechar vira venda no turno aberto (entra no fechamento do dia).
-- 5. fn_pedido_site: o cardápio fecha o pedido sem passar pelo WhatsApp.

BEGIN;

-- [{ "nome": "Queijo", "max": 1, "opcoes": [{ "nome": "Cheddar", "preco": 0 }] }]
ALTER TABLE delivery_menu ADD COLUMN grupos JSONB
  CHECK (grupos IS NULL OR jsonb_typeof(grupos) = 'array');

ALTER TABLE locations
  ADD COLUMN garcom_enabled BOOLEAN NOT NULL DEFAULT false,
  -- Pix copia e cola gerado no cardápio. NULL = não gera (paga como hoje).
  ADD COLUMN pix_chave TEXT CHECK (char_length(pix_chave) BETWEEN 1 AND 77),
  ADD COLUMN pix_nome TEXT CHECK (char_length(pix_nome) BETWEEN 1 AND 25),
  ADD COLUMN pix_cidade TEXT CHECK (char_length(pix_cidade) BETWEEN 1 AND 15);

-- ------------------------------------------------------------------ preço

-- Preço unitário de um item do cardápio com tamanho e opções escolhidas.
-- Erro (EXCEPTION) se item, tamanho ou opção não existir, ou passar do máximo.
CREATE FUNCTION fn_preco_item(p_item UUID, p_tamanho TEXT, p_opcoes TEXT[])
RETURNS NUMERIC LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  m delivery_menu;
  preco NUMERIC;
  g JSONB;
  o JSONB;
  n INT;
  achadas INT := 0;
  extras INT;
BEGIN
  SELECT * INTO m FROM delivery_menu WHERE id = p_item AND ativo;
  IF NOT FOUND THEN RAISE EXCEPTION 'Item não existe no cardápio'; END IF;

  SELECT (t->>'preco')::NUMERIC INTO preco FROM jsonb_array_elements(m.tamanhos) t
   WHERE t->>'nome' = p_tamanho OR jsonb_array_length(m.tamanhos) = 1 LIMIT 1;
  IF preco IS NULL THEN RAISE EXCEPTION 'Tamanho "%" não existe em %', p_tamanho, m.nome; END IF;

  p_opcoes := coalesce(p_opcoes, '{}');

  -- Grupos com preço por opção (hambúrguer).
  FOR g IN SELECT * FROM jsonb_array_elements(coalesce(m.grupos, '[]')) LOOP
    n := 0;
    FOR o IN SELECT * FROM jsonb_array_elements(g->'opcoes') LOOP
      IF (o->>'nome') = ANY (p_opcoes) THEN
        n := n + 1;
        preco := preco + coalesce((o->>'preco')::NUMERIC, 0);
      END IF;
    END LOOP;
    IF n > coalesce((g->>'max')::INT, 99) THEN
      RAISE EXCEPTION '% aceita no máximo % em %', m.nome, g->>'max', g->>'nome';
    END IF;
    achadas := achadas + n;
  END LOOP;

  -- Item de montar (açaí): extra acima dos inclusos, preço único.
  IF m.acomp_opcoes IS NOT NULL THEN
    n := (SELECT count(*) FROM unnest(p_opcoes) e WHERE e = ANY (m.acomp_opcoes));
    extras := greatest(0, n - coalesce(m.acomp_inclusos, 0));
    preco := preco + extras * coalesce(m.acomp_extra, 0);
    achadas := achadas + n;
  END IF;

  IF achadas <> cardinality(p_opcoes) THEN
    RAISE EXCEPTION 'Opção que não existe em %', m.nome;
  END IF;
  RETURN round(preco, 2);
END $$;

-- Recalcula uma lista de itens do cliente/garçom: devolve os itens com nome e
-- preço do banco, no formato que delivery_orders e a comanda já usam.
-- Entrada: [{ "item_id", "tamanho", "opcoes": [...], "qtd", "obs" }]
CREATE FUNCTION fn_calcular_itens(p_loja UUID, p_itens JSONB)
RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  a JSONB;
  m delivery_menu;
  qtd INT;
  opcoes TEXT[];
  saida JSONB := '[]';
  obs TEXT;
BEGIN
  IF jsonb_typeof(p_itens) <> 'array' OR jsonb_array_length(p_itens) = 0 THEN
    RAISE EXCEPTION 'Pedido sem itens';
  END IF;
  FOR a IN SELECT * FROM jsonb_array_elements(p_itens) LOOP
    SELECT * INTO m FROM delivery_menu WHERE id = (a->>'item_id')::UUID AND location_id = p_loja AND ativo;
    IF NOT FOUND THEN RAISE EXCEPTION 'Item não existe no cardápio desta loja'; END IF;
    qtd := (a->>'qtd')::INT;
    IF qtd IS NULL OR qtd < 1 OR qtd > 30 THEN RAISE EXCEPTION 'Quantidade inválida'; END IF;
    opcoes := ARRAY(SELECT jsonb_array_elements_text(coalesce(a->'opcoes', '[]')));
    obs := nullif(concat_ws('; ',
      nullif(array_to_string(opcoes, ', '), ''),
      nullif(left(trim(a->>'obs'), 120), '')), '');
    saida := saida || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
      'nome', m.nome,
      'tamanho', CASE WHEN jsonb_array_length(m.tamanhos) > 1 THEN a->>'tamanho' ELSE '' END,
      'qtd', qtd,
      'preco', fn_preco_item(m.id, a->>'tamanho', opcoes),
      'obs', obs)));
  END LOOP;
  RETURN saida;
END $$;

REVOKE ALL ON FUNCTION fn_preco_item(UUID, TEXT, TEXT[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION fn_calcular_itens(UUID, JSONB) FROM PUBLIC;

-- ------------------------------------------------------------------ salão

CREATE TABLE mesa_pedidos (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero        BIGINT GENERATED ALWAYS AS IDENTITY,
  location_id   UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  mesa          TEXT NOT NULL CHECK (char_length(mesa) BETWEEN 1 AND 20),
  -- Mesmo formato de delivery_orders.itens: [{ nome, tamanho, qtd, preco, obs }]
  itens         JSONB NOT NULL CHECK (jsonb_typeof(itens) = 'array' AND jsonb_array_length(itens) > 0),
  total         NUMERIC(10,2) NOT NULL CHECK (total >= 0),
  garcom        TEXT CHECK (char_length(garcom) <= 40),
  impresso      BOOLEAN NOT NULL DEFAULT false,
  cancelado     BOOLEAN NOT NULL DEFAULT false,
  -- Conta fechada: o pedido virou parte da venda sale_id.
  fechado_em    TIMESTAMPTZ,
  sale_id       UUID REFERENCES sales(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX mesa_pedidos_abertos_idx ON mesa_pedidos (location_id, mesa) WHERE fechado_em IS NULL;
CREATE INDEX mesa_pedidos_location_idx ON mesa_pedidos (location_id, created_at DESC);

ALTER TABLE mesa_pedidos ENABLE ROW LEVEL SECURITY;

-- Lê e marca impresso/cancelado quem é da loja. Inserir e fechar só pelas funções.
CREATE POLICY "mesa_pedidos_select_own" ON mesa_pedidos FOR SELECT TO authenticated
  USING (location_id = get_my_location_id() OR is_owner_of_location(location_id));
CREATE POLICY "mesa_pedidos_update_own" ON mesa_pedidos FOR UPDATE TO authenticated
  USING (location_id = get_my_location_id() AND fechado_em IS NULL)
  WITH CHECK (location_id = get_my_location_id());

ALTER PUBLICATION supabase_realtime ADD TABLE mesa_pedidos;

CREATE FUNCTION fn_lancar_mesa(p_mesa TEXT, p_itens JSONB, p_garcom TEXT DEFAULT NULL)
RETURNS mesa_pedidos LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  loja UUID := get_my_location_id();
  itens JSONB;
  r mesa_pedidos;
BEGIN
  IF loja IS NULL OR NOT EXISTS (SELECT 1 FROM locations WHERE id = loja AND garcom_enabled) THEN
    RAISE EXCEPTION 'Garçom não está ligado nesta loja';
  END IF;
  itens := fn_calcular_itens(loja, p_itens);
  INSERT INTO mesa_pedidos (location_id, mesa, itens, total, garcom)
  VALUES (loja, trim(p_mesa), itens,
          (SELECT round(sum((i->>'qtd')::INT * (i->>'preco')::NUMERIC), 2) FROM jsonb_array_elements(itens) i),
          nullif(left(trim(p_garcom), 40), ''))
  RETURNING * INTO r;
  RETURN r;
END $$;

-- Fecha a conta da mesa: uma venda no turno aberto da loja com todos os
-- pedidos abertos e não cancelados. Sem turno aberto, não fecha (a venda
-- precisa entrar no fechamento do dia).
CREATE FUNCTION fn_fechar_mesa(p_mesa TEXT, p_pagamento TEXT)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  loja UUID := get_my_location_id();
  turno UUID;
  total NUMERIC;
  itens JSONB;
  venda UUID := gen_random_uuid();
BEGIN
  IF loja IS NULL OR NOT EXISTS (SELECT 1 FROM locations WHERE id = loja AND garcom_enabled) THEN
    RAISE EXCEPTION 'Garçom não está ligado nesta loja';
  END IF;
  IF p_pagamento NOT IN ('pix', 'credit', 'debit', 'cash') THEN
    RAISE EXCEPTION 'Forma de pagamento inválida';
  END IF;
  SELECT id INTO turno FROM shifts WHERE location_id = loja AND status = 'open'
   ORDER BY opened_at DESC LIMIT 1;
  IF turno IS NULL THEN RAISE EXCEPTION 'Caixa fechado: abra o turno no PDV antes de fechar a conta'; END IF;

  -- Trava as linhas: dois celulares fechando a mesma mesa não duplicam a venda.
  PERFORM 1 FROM mesa_pedidos WHERE location_id = loja AND mesa = p_mesa AND fechado_em IS NULL FOR UPDATE;

  SELECT jsonb_agg(jsonb_build_object(
           'type', 'unit', 'product_id', NULL,
           'product_name', trim(concat_ws(' ', i->>'nome', nullif(i->>'tamanho', ''))) ||
                           coalesce(' (' || (i->>'obs') || ')', ''),
           'quantity', (i->>'qtd')::INT, 'unit_price', (i->>'preco')::NUMERIC,
           'amount', round((i->>'qtd')::INT * (i->>'preco')::NUMERIC, 2)))
    INTO itens
    FROM mesa_pedidos p, jsonb_array_elements(p.itens) i
   WHERE p.location_id = loja AND p.mesa = p_mesa AND p.fechado_em IS NULL AND NOT p.cancelado;
  SELECT round(sum((i->>'amount')::NUMERIC), 2) INTO total FROM jsonb_array_elements(itens) i;
  IF total IS NULL OR total <= 0 THEN RAISE EXCEPTION 'Mesa sem pedido aberto'; END IF;

  INSERT INTO sales (id, shift_id, location_id, weight_grams, weight_source, price_per_gram,
                     amount, payment_method, is_combined, combined_order_name, combined_items)
  VALUES (venda, turno, loja, 0, 'manual', 0, total, p_pagamento, true, 'Mesa ' || p_mesa, itens);

  UPDATE mesa_pedidos SET fechado_em = now(), sale_id = CASE WHEN cancelado THEN NULL ELSE venda END
   WHERE location_id = loja AND mesa = p_mesa AND fechado_em IS NULL;
  RETURN venda;
END $$;

REVOKE ALL ON FUNCTION fn_lancar_mesa(TEXT, JSONB, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION fn_fechar_mesa(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION fn_lancar_mesa(TEXT, JSONB, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION fn_fechar_mesa(TEXT, TEXT) TO authenticated;

-- ------------------------------------------------------------------ site

-- O cardápio fecha o pedido direto. Preço recalculado aqui; o que o navegador
-- manda de preço é ignorado. Devolve número, total e os dados do Pix.
-- ponytail: anônimo pode criar pedido sem limite de taxa; se aparecer spam,
-- limitar por telefone/minuto aqui.
CREATE FUNCTION fn_pedido_site(
  p_loja UUID, p_nome TEXT, p_telefone TEXT, p_endereco TEXT, p_itens JSONB,
  p_pagamento TEXT, p_troco NUMERIC DEFAULT NULL, p_obs TEXT DEFAULT NULL, p_retirada BOOLEAN DEFAULT false)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  l locations;
  itens JSONB;
  subtotal NUMERIC;
  taxa NUMERIC;
  fone TEXT := regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g');
  r delivery_orders;
BEGIN
  SELECT * INTO l FROM locations WHERE id = p_loja AND delivery_enabled AND active;
  IF NOT FOUND THEN RAISE EXCEPTION 'Loja sem delivery'; END IF;
  IF char_length(trim(coalesce(p_nome, ''))) < 2 THEN RAISE EXCEPTION 'Informe seu nome'; END IF;
  IF char_length(fone) < 10 THEN RAISE EXCEPTION 'Informe o WhatsApp com DDD'; END IF;
  IF NOT p_retirada AND char_length(trim(coalesce(p_endereco, ''))) < 8 THEN
    RAISE EXCEPTION 'Informe o endereço completo';
  END IF;
  IF p_pagamento NOT IN ('Pix', 'Cartão na entrega', 'Dinheiro') THEN RAISE EXCEPTION 'Forma de pagamento inválida'; END IF;

  itens := fn_calcular_itens(p_loja, p_itens);
  subtotal := (SELECT sum((i->>'qtd')::INT * (i->>'preco')::NUMERIC) FROM jsonb_array_elements(itens) i);
  taxa := CASE WHEN p_retirada THEN 0 ELSE coalesce(l.delivery_fee, 0) END;
  IF p_troco IS NOT NULL AND p_troco < subtotal + taxa THEN p_troco := NULL; END IF;
  IF length(fone) <= 11 THEN fone := '55' || fone; END IF;

  INSERT INTO delivery_orders (location_id, cliente_nome, cliente_telefone, endereco, itens, total,
                               pagamento, troco_para, observacao, whatsapp_chat)
  VALUES (p_loja, left(trim(p_nome), 80), left(fone, 20),
          CASE WHEN p_retirada THEN 'Retirada na loja' ELSE left(trim(p_endereco), 300) END,
          itens, round(subtotal + taxa, 2), p_pagamento,
          CASE WHEN p_pagamento = 'Dinheiro' THEN p_troco END,
          nullif(left(trim(coalesce(p_obs, '')), 300), ''), fone || '@c.us')
  RETURNING * INTO r;

  RETURN jsonb_build_object('id', r.id, 'numero', r.numero, 'total', r.total, 'taxa', taxa,
    'pix_chave', CASE WHEN p_pagamento = 'Pix' THEN l.pix_chave END,
    'pix_nome', l.pix_nome, 'pix_cidade', l.pix_cidade);
END $$;

REVOKE ALL ON FUNCTION fn_pedido_site(UUID, TEXT, TEXT, TEXT, JSONB, TEXT, NUMERIC, TEXT, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION fn_pedido_site(UUID, TEXT, TEXT, TEXT, JSONB, TEXT, NUMERIC, TEXT, BOOLEAN) TO anon, authenticated;

COMMIT;
