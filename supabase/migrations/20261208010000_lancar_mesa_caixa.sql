-- O caixa lança na conta da mesa o que vendeu no balcão (açaí por peso, avulsos).
-- Diferente do garçom (fn_lancar_mesa), o preço vem do caixa, não do cardápio:
-- açaí por peso não está no cardápio, e o caixa já registra venda de qualquer valor.
-- Não vai para a cozinha: o pedido nasce impresso. Só função nova; nada muda no que existe.
CREATE FUNCTION fn_lancar_mesa_caixa(p_mesa TEXT, p_itens JSONB)
RETURNS mesa_pedidos LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  loja UUID := get_my_location_id();
  r mesa_pedidos;
BEGIN
  IF loja IS NULL OR NOT EXISTS (SELECT 1 FROM locations WHERE id = loja AND garcom_enabled) THEN
    RAISE EXCEPTION 'Garçom não está ligado nesta loja';
  END IF;
  IF jsonb_typeof(p_itens) <> 'array' OR jsonb_array_length(p_itens) = 0 OR EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_itens) i
     WHERE coalesce(trim(i->>'nome'), '') = '' OR (i->>'qtd')::INT < 1 OR (i->>'preco')::NUMERIC < 0
  ) THEN
    RAISE EXCEPTION 'Itens inválidos';
  END IF;

  INSERT INTO mesa_pedidos (location_id, mesa, itens, total, garcom, impresso)
  VALUES (
    loja, trim(p_mesa),
    (SELECT jsonb_agg(jsonb_build_object(
              'nome', left(trim(i->>'nome'), 80),
              'tamanho', coalesce(i->>'tamanho', ''),
              'qtd', (i->>'qtd')::INT,
              'preco', round((i->>'preco')::NUMERIC, 2),
              'obs', nullif(trim(i->>'obs'), '')))
       FROM jsonb_array_elements(p_itens) i),
    (SELECT round(sum((i->>'qtd')::INT * round((i->>'preco')::NUMERIC, 2)), 2) FROM jsonb_array_elements(p_itens) i),
    'Caixa', true)
  RETURNING * INTO r;
  RETURN r;
END $$;

REVOKE ALL ON FUNCTION fn_lancar_mesa_caixa(TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION fn_lancar_mesa_caixa(TEXT, JSONB) TO authenticated;
