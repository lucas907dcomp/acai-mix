// Textos e limites do caixa da loja com garçom (Pepi). Editar aqui não mexe no layout.
import type { StatusDelivery } from '@/lib/delivery'

/** Minutos desde o último pedido da mesa em que a cor muda. */
export const limitesMesa = { atencao: 10, atrasado: 20 }

export const caixa = {
  acaiLinha1: 'Rei do',
  acaiLinha2: 'Açaí',
  balanca: 'balança',
  salao: 'Salão',
  mesasOcupadas: (n: number, total: number) => (total ? `${n} de ${total} mesas` : `${n} mesas abertas`),
  livres: (n: number) => (n === 1 ? '1 mesa livre' : `${n} mesas livres`),
  semMesa: 'Nenhuma mesa aberta. O pedido do garçom aparece aqui e imprime sozinho.',
  chegou: 'Chegou',
  naCozinha: 'Na cozinha',
  nadaChegou: 'Nenhum pedido novo',
  nadaNaCozinha: 'Nada na cozinha',
  imprimindo: 'saindo na impressora',
  impresso: 'impresso',
  imprimir: 'Imprimir',
  novos: (n: number) => (n === 1 ? '1 novo' : `${n} novos`),
  pedidoNovo: 'pedido novo',
  ha: (min: number) => (min < 1 ? 'agora' : `há ${min} min`),
  delivery: 'Delivery',
  whatsapp: 'WhatsApp IA',
  semDelivery: 'Nenhum delivery aberto',
}

export const faseDelivery: Partial<Record<StatusDelivery, string>> = {
  novo: 'novo',
  preparo: 'em preparo',
  aguardando: 'esperando entregador',
  saiu: 'saiu para entrega',
}
