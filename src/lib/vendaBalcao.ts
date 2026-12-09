// Venda do balcão no caixa da Pepi: açaí pesado + avulsos numa venda só, ou
// lançados na conta de uma mesa. Só regra, sem rede: testável.
import type { ItemDelivery } from '@/lib/delivery'
import type { CombinedItemRecord, PaymentMethod, PaymentSplitItem, Sale, WeightSource } from '@/types'

export interface AcaiPesado {
  gramas: number
  precoGrama: number
  casquinha: boolean
  /** Já com a casquinha. */
  valor: number
  fonte: WeightSource
}

export interface LinhaAvulso {
  id: string
  nome: string
  preco: number
  qtd: number
}

export interface Pagamento {
  forma: PaymentMethod
  /** Dividido em duas formas: quanto vai na segunda (a primeira fica com o resto). */
  segunda: { forma: PaymentMethod; valor: number } | null
  /** Dinheiro recebido, na parte que é em dinheiro. */
  recebido: number | null
}

const centavos = (v: number) => Math.round(v * 100) / 100

export const totalDaVenda = (acai: AcaiPesado | null, avulsos: LinhaAvulso[]) =>
  centavos((acai?.valor ?? 0) + avulsos.reduce((s, a) => s + a.preco * a.qtd, 0))

/** Quanto do total é em dinheiro (para o troco), ou null se nada é em dinheiro. */
export function parteEmDinheiro(total: number, p: Pagamento): number | null {
  if (p.forma === 'cash') return centavos(p.segunda ? total - p.segunda.valor : total)
  if (p.segunda?.forma === 'cash') return centavos(p.segunda.valor)
  return null
}

/** Pagamento fecha? Dinheiro precisa cobrir a parte em dinheiro; a divisão precisa caber no total. */
export function pagamentoOk(total: number, p: Pagamento): boolean {
  if (total <= 0) return false
  if (p.segunda && (p.segunda.forma === p.forma || p.segunda.valor <= 0 || p.segunda.valor >= total)) return false
  const dinheiro = parteEmDinheiro(total, p)
  return dinheiro === null || (p.recebido !== null && p.recebido >= dinheiro)
}

/**
 * A venda que vai para a tabela sales, no formato que o resto do sistema já lê:
 * só açaí = venda de peso; um avulso sozinho = venda de produto; misturado = venda conjunta.
 */
export function montarVenda(
  acai: AcaiPesado | null,
  avulsos: LinhaAvulso[],
  p: Pagamento,
  base: Pick<Sale, 'id' | 'shift_id' | 'location_id' | 'created_at'>
): Sale {
  const total = totalDaVenda(acai, avulsos)
  const dinheiro = parteEmDinheiro(total, p)
  const split: PaymentSplitItem[] | null = p.segunda
    ? [
        { method: p.forma, amount: centavos(total - p.segunda.valor) },
        { method: p.segunda.forma, amount: centavos(p.segunda.valor) },
      ]
    : null
  const comum = {
    ...base,
    amount: total,
    payment_method: p.forma,
    amount_received: dinheiro !== null ? p.recebido : null,
    change_returned: dinheiro !== null && p.recebido !== null ? centavos(p.recebido - dinheiro) : null,
    payment_split: split,
    sync_reconciled: false,
    synced_at: null,
    created_offline: false,
  }

  if (acai && !avulsos.length) {
    return {
      ...comum,
      weight_grams: acai.gramas,
      weight_source: acai.fonte,
      price_per_gram: acai.precoGrama,
      has_casquinha: acai.casquinha,
    }
  }
  if (!acai && avulsos.length === 1) {
    const [a] = avulsos
    return {
      ...comum,
      weight_grams: 0,
      weight_source: 'manual',
      price_per_gram: 0,
      has_casquinha: false,
      product_id: a.id,
      quantity: a.qtd,
    }
  }
  const itens: CombinedItemRecord[] = [
    ...(acai
      ? [{ type: 'weight' as const, weight_grams: acai.gramas, price_per_gram: acai.precoGrama, has_casquinha: acai.casquinha, product_id: null, amount: acai.valor }]
      : []),
    ...avulsos.map((a) => ({
      type: 'unit' as const,
      product_id: a.id,
      product_name: a.nome,
      quantity: a.qtd,
      unit_price: a.preco,
      amount: centavos(a.preco * a.qtd),
    })),
  ]
  return {
    ...comum,
    weight_grams: acai?.gramas ?? 0,
    weight_source: 'manual',
    price_per_gram: 0,
    has_casquinha: false,
    is_combined: true,
    combined_order_name: 'Balcão',
    combined_items: itens,
  }
}

/** Os mesmos itens no formato da conta da mesa (mesa_pedidos.itens). */
export function itensParaMesa(acai: AcaiPesado | null, avulsos: LinhaAvulso[]): ItemDelivery[] {
  return [
    ...(acai ? [{ nome: 'Açaí', tamanho: `${acai.gramas} g`, qtd: 1, preco: acai.valor, obs: acai.casquinha ? 'com casquinha' : null }] : []),
    ...avulsos.map((a) => ({ nome: a.nome, tamanho: '', qtd: a.qtd, preco: a.preco, obs: null })),
  ]
}
