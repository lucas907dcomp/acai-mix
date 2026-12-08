-- Tema de cores do PDV por loja (nomes em src/lib/temas.ts). Nulo = roxo de sempre.
ALTER TABLE locations ADD COLUMN IF NOT EXISTS pdv_tema TEXT;
UPDATE locations SET pdv_tema = 'pepi' WHERE id = 'feed0000-0000-4000-8000-000000000001';
