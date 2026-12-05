-- Teste da migration do salão: rodar com  python scripts/sql.py --teste <migration> supabase/seed/pepi.sql supabase/tests/salao_garcom_test.sql
-- Tudo dentro de BEGIN ... ROLLBACK: nada fica no banco. Falha = EXCEPTION.
DO $$
DECLARE
  loja UUID := 'feed0000-0000-4000-8000-000000000001';
  u UUID := gen_random_uuid();
  pepinho UUID; diplomata UUID; puro UUID;
  r mesa_pedidos;
  venda UUID;
  s sales;
  site JSONB;
  vendas_antes INT;
BEGIN
  SELECT id INTO pepinho FROM delivery_menu WHERE location_id = loja AND nome = 'Pepinho';
  SELECT id INTO diplomata FROM delivery_menu WHERE location_id = loja AND nome = 'Açaí Diplomata';
  SELECT id INTO puro FROM delivery_menu WHERE location_id = loja AND nome = 'Açaí puro';

  -- preço: 180g 24 + Cheddar 0 + Bacon de pernil 8 + Ovo 3 = 35
  ASSERT fn_preco_item(pepinho, 'Blend 180g', ARRAY['Cheddar','Bacon de pernil','Ovo caipira']) = 35, 'preço pepinho';
  -- açaí de montar: M 19,9 + 6 acomp (4 inclusos) = 2 x 2,50
  ASSERT fn_preco_item(puro, 'M 500 ml', ARRAY['Granola','Paçoca','Banana','Morango','Confete','Leite em pó']) = 24.9, 'preço açaí montar';
  BEGIN
    PERFORM fn_preco_item(pepinho, 'Blend 90g', ARRAY['Cheddar','Prato']);
    RAISE EXCEPTION 'devia recusar 2 queijos';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM = 'devia recusar 2 queijos' THEN RAISE; END IF;
  END;
  BEGIN
    PERFORM fn_preco_item(pepinho, 'Blend 90g', ARRAY['Picanha']);
    RAISE EXCEPTION 'devia recusar opção inexistente';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM = 'devia recusar opção inexistente' THEN RAISE; END IF;
  END;

  -- garçom logado na loja
  INSERT INTO auth.users (id, email, aud, role) VALUES (u, 'teste-garcom@x.invalid', 'authenticated', 'authenticated');
  INSERT INTO user_profiles (id, location_id, role, display_name) VALUES (u, loja, 'staff', 'Teste');
  PERFORM set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  ASSERT get_my_location_id() = loja, 'login fake';

  -- sem turno aberto, não fecha
  r := fn_lancar_mesa('3', jsonb_build_array(
    jsonb_build_object('item_id', pepinho, 'tamanho', 'Blend 180g', 'opcoes', jsonb_build_array('Cheddar','Bacon de pernil'), 'qtd', 2, 'obs', 'sem cebola'),
    jsonb_build_object('item_id', diplomata, 'tamanho', 'M 500 ml', 'qtd', 1, 'preco', 0.01)), 'Ana');
  ASSERT r.total = 2 * 32 + 22.9, 'total do pedido ' || r.total;
  ASSERT r.itens->0->>'obs' = 'Cheddar, Bacon de pernil; sem cebola', 'obs ' || (r.itens->0->>'obs');
  BEGIN
    PERFORM fn_fechar_mesa('3', 'pix');
    RAISE EXCEPTION 'devia exigir turno';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM = 'devia exigir turno' THEN RAISE; END IF;
  END;

  INSERT INTO shifts (location_id, shift_number, opened_by, status) VALUES (loja, 1, u, 'open');
  -- 2º pedido na mesma mesa, 1 cancelado em outra
  PERFORM fn_lancar_mesa('3', jsonb_build_array(jsonb_build_object('item_id', pepinho, 'tamanho', 'Blend 90g', 'qtd', 1)));
  r := fn_lancar_mesa('5', jsonb_build_array(jsonb_build_object('item_id', pepinho, 'tamanho', 'Blend 90g', 'qtd', 1)));
  UPDATE mesa_pedidos SET cancelado = true WHERE id = r.id;

  SELECT count(*) INTO vendas_antes FROM sales WHERE location_id = loja;
  venda := fn_fechar_mesa('3', 'pix');
  SELECT * INTO s FROM sales WHERE id = venda;
  ASSERT s.amount = 64 + 22.9 + 22, 'venda ' || s.amount;
  ASSERT jsonb_array_length(s.combined_items) = 3, 'itens da venda';
  ASSERT s.combined_order_name = 'Mesa 3', 'nome';
  ASSERT (SELECT count(*) FROM sales WHERE location_id = loja) = vendas_antes + 1, 'uma venda só';
  ASSERT NOT EXISTS (SELECT 1 FROM mesa_pedidos WHERE location_id = loja AND mesa = '3' AND fechado_em IS NULL), 'mesa 3 fechou';
  ASSERT (SELECT total_sales FROM shifts WHERE location_id = loja AND status = 'open') = s.amount, 'trigger do turno';
  BEGIN
    PERFORM fn_fechar_mesa('5', 'pix');
    RAISE EXCEPTION 'mesa só com cancelado devia recusar';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM = 'mesa só com cancelado devia recusar' THEN RAISE; END IF;
  END;

  -- site: preço do navegador ignorado, retirada sem taxa
  PERFORM set_config('request.jwt.claims', '{"role":"anon"}', true);
  site := fn_pedido_site(loja, 'Maria', '(79) 99999-0000', '', jsonb_build_array(
    jsonb_build_object('item_id', pepinho, 'tamanho', 'Blend 90g', 'qtd', 1, 'preco', 1)), 'Pix', NULL, NULL, true);
  ASSERT (site->>'total')::NUMERIC = 22, 'site total ' || site;
  ASSERT (SELECT whatsapp_chat FROM delivery_orders WHERE id = (site->>'id')::UUID) = '5579999990000@c.us', 'chat';

  -- garçom de outra loja não lança
  UPDATE locations SET garcom_enabled = false WHERE id = loja;
  BEGIN
    PERFORM fn_lancar_mesa('1', jsonb_build_array(jsonb_build_object('item_id', pepinho, 'tamanho', 'Blend 90g', 'qtd', 1)));
    RAISE EXCEPTION 'devia recusar loja sem garçom';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM = 'devia recusar loja sem garçom' THEN RAISE; END IF;
  END;
  RAISE NOTICE 'OK';
END $$;
SELECT 'todos os testes passaram' AS resultado;
