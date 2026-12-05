-- Loja Pepi Burguer + Rei do Açaí (05/12/2026): demonstração com o cardápio real
-- da hamburgueria (copiado do Caju Menu dele em 04/12) e os açaís de EXEMPLO da
-- loja Demonstração até o dono passar os dele. Rodar uma vez.

BEGIN;

INSERT INTO locations (id, name, brand_name, logo_url, active, table_count, garcom_enabled,
  finance_enabled, delivery_enabled, delivery_whatsapp, delivery_cor, delivery_info, delivery_fee)
VALUES ('feed0000-0000-4000-8000-000000000001', 'Pepi Burguer', 'Pepi Burguer',
  '/lojas/pepi/logo.png', true, 10, true, true, true, '5579996681077', '#7A0B14',
  'Hambúrguer artesanal (Pepi Burguer) e açaí (Rei do Açaí) no mesmo lugar. Pagamento: Pix, cartão ou dinheiro na entrega. Também dá para retirar na loja.',
  0);

-- PDV: açaí por peso (preço da Demonstração, a confirmar) e bebidas avulsas.
INSERT INTO products (location_id, name, product_type, price_per_gram, unit_price, sort_order) VALUES
  ('feed0000-0000-4000-8000-000000000001', 'Açaí', 'weight', 0.059990, NULL, 0),
  ('feed0000-0000-4000-8000-000000000001', 'Água mineral', 'unit', 0.000100, 3.00, 10),
  ('feed0000-0000-4000-8000-000000000001', 'Refrigerante lata', 'unit', 0.000100, 6.00, 20),
  ('feed0000-0000-4000-8000-000000000001', 'Coca litro', 'unit', 0.000100, 10.00, 30);

-- Cardápio (delivery e garçom usam o mesmo).
WITH g AS (
  SELECT jsonb_build_array(
    jsonb_build_object('nome', 'Queijo', 'max', 1, 'opcoes', jsonb_build_array(
      jsonb_build_object('nome', 'Cheddar', 'preco', 0),
      jsonb_build_object('nome', 'Prato', 'preco', 0),
      jsonb_build_object('nome', 'Coalho', 'preco', 0)))) AS queijo,
  jsonb_build_array(
    jsonb_build_object('nome', 'Porções extras', 'max', 10, 'opcoes', jsonb_build_array(
      jsonb_build_object('nome', 'Salada', 'preco', 5),
      jsonb_build_object('nome', 'Ovo caipira', 'preco', 3),
      jsonb_build_object('nome', 'Duas fatias de queijo', 'preco', 6),
      jsonb_build_object('nome', 'Molho da casa', 'preco', 2),
      jsonb_build_object('nome', 'Bacon de pernil', 'preco', 8),
      jsonb_build_object('nome', 'Blend 90g extra', 'preco', 8),
      jsonb_build_object('nome', 'Blend 180g extra', 'preco', 12),
      jsonb_build_object('nome', 'Bacon em fatias', 'preco', 8)))) AS extras
)
INSERT INTO delivery_menu (location_id, secao, nome, tamanhos, grupos, foto_url, ordem)
SELECT 'feed0000-0000-4000-8000-000000000001', 'Hambúrgueres', nome,
  CASE WHEN p180 IS NULL THEN jsonb_build_array(jsonb_build_object('nome', 'Único', 'preco', p90))
       ELSE jsonb_build_array(jsonb_build_object('nome', 'Blend 90g', 'preco', p90),
                              jsonb_build_object('nome', 'Blend 180g', 'preco', p180)) END,
  CASE WHEN com_queijo THEN g.queijo || g.extras ELSE g.extras END,
  '/lojas/pepi/' || foto || '.webp', ordem
FROM g, (VALUES
  ('Pepinho',     22, 24,   true,  'pepinho',      10),
  ('Pepi Salada', 23, 26,   true,  'pepi-salada',  20),
  ('Pepi Caipira',23, 26,   true,  'pepi-caipira', 30),
  ('Pepi Melaço', 24, 27,   false, 'pepi-melaco',  40),
  ('Pepi Bacon',  25, 28,   true,  'pepi-bacon',   50),
  ('Pepi BBQ',    27, 30,   true,  'pepi-bbq',     60),
  ('Big Pepi',    35, NULL, true,  'big-pepi',     70)
) v(nome, p90, p180, com_queijo, foto, ordem);

INSERT INTO delivery_menu (location_id, secao, nome, descricao, tamanhos, foto_url, ordem) VALUES
  ('feed0000-0000-4000-8000-000000000001', 'Bebidas', 'Refrigerante lata', NULL,
    '[{"nome":"Coca-Cola","preco":6},{"nome":"Guaraná","preco":6}]', '/lojas/pepi/refrigerante-lata.webp', 200),
  ('feed0000-0000-4000-8000-000000000001', 'Bebidas', 'Coca litro', NULL, '[{"nome":"1 L","preco":10}]', '/lojas/pepi/coca-litro.webp', 210),
  ('feed0000-0000-4000-8000-000000000001', 'Bebidas', 'Guaraná litro', NULL, '[{"nome":"1 L","preco":9}]', '/lojas/pepi/guarana-litro.webp', 220),
  ('feed0000-0000-4000-8000-000000000001', 'Bebidas', 'H2O', NULL, '[{"nome":"500 ml","preco":7}]', '/lojas/pepi/h2o.webp', 230),
  ('feed0000-0000-4000-8000-000000000001', 'Bebidas', 'Água mineral', NULL, '[{"nome":"500 ml","preco":3}]', '/lojas/pepi/agua-mineral.webp', 240),
  ('feed0000-0000-4000-8000-000000000001', 'Bebidas', 'Suco de polpa com leite', 'Confira com o atendente as polpas do dia.', '[{"nome":"Copo","preco":6}]', '/lojas/pepi/suco-polpa-leite.webp', 250),
  ('feed0000-0000-4000-8000-000000000001', 'Bebidas', 'Suco de laranja', NULL, '[{"nome":"Copo","preco":7}]', '/lojas/pepi/suco-laranja.webp', 260),
  ('feed0000-0000-4000-8000-000000000001', 'Bebidas', 'Jarra de suco de polpa', 'Confira com o atendente as polpas do dia.', '[{"nome":"Jarra","preco":12}]', '/lojas/pepi/jarra-suco-polpa.webp', 270);

-- Açaí: os itens de EXEMPLO da Demonstração, até o Rei do Açaí passar os dele.
INSERT INTO delivery_menu (location_id, secao, nome, descricao, tamanhos, foto_url, acomp_inclusos, acomp_extra, acomp_opcoes, ordem)
SELECT 'feed0000-0000-4000-8000-000000000001', 'Açaí · Rei do Açaí', nome, descricao, tamanhos, foto_url,
       acomp_inclusos, acomp_extra, acomp_opcoes, 100 + ordem
FROM delivery_menu
WHERE location_id = 'de000000-0000-4000-8000-000000000001' AND secao IN ('Açaís da casa', 'Monte o seu');

COMMIT;
