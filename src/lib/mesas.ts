// Salão com garçom no celular: pedidos de mesa (mesa_pedidos) e a comanda
// que sai na impressora do caixa para a cozinha.
import type { Conta } from '@/lib/imprimirConta'
import type { CombinedOrderUnitItem } from '@/stores/combinedOrderStore'
import { descreverItemDelivery, type ItemDelivery } from '@/lib/delivery'

export interface PedidoMesa {
  id: string
  numero: number
  mesa: string
  itens: ItemDelivery[]
  total: number
  garcom: string | null
  impresso: boolean
  cancelado: boolean
  created_at: string
}

export const COLUNAS_MESA = 'id, numero, mesa, itens, total, garcom, impresso, cancelado, created_at'

/** Mesas fixas da loja + Balcão (pedido para viagem ou no balcão). */
export const nomesDasMesas = (qtd: number) => [...Array.from({ length: qtd }, (_, i) => String(i + 1)), 'Balcão']

export const rotuloMesa = (m: string) => (/^\d+$/.test(m) ? `Mesa ${m}` : m)

export interface ContaMesa {
  mesa: string
  pedidos: PedidoMesa[]
  total: number
  desde: string
}

/** Pedidos abertos agrupados por mesa; cancelado aparece mas não soma. */
export function contasPorMesa(pedidos: PedidoMesa[]): Map<string, ContaMesa> {
  const contas = new Map<string, ContaMesa>()
  for (const p of pedidos) {
    const c = contas.get(p.mesa) ?? { mesa: p.mesa, pedidos: [], total: 0, desde: p.created_at }
    c.pedidos.push(p)
    if (!p.cancelado) c.total = Math.round((c.total + Number(p.total)) * 100) / 100
    if (p.created_at < c.desde) c.desde = p.created_at
    contas.set(p.mesa, c)
  }
  return contas
}

/** Comanda da cozinha: um pedido do garçom. */
export function comandaDoPedido(p: PedidoMesa, loja: string): Conta {
  const itens: CombinedOrderUnitItem[] = p.itens.map((i, k) => ({
    id: String(k),
    type: 'unit',
    product_id: '',
    product_name: descreverItemDelivery(i).trim(),
    quantity: i.qtd,
    unit_price: i.preco,
    amount: Math.round(i.qtd * i.preco * 100) / 100,
  }))
  return {
    loja,
    mesa: `${rotuloMesa(p.mesa).toUpperCase()} - PEDIDO #${p.numero}`,
    itens,
    total: Number(p.total),
    quando: new Date(p.created_at),
    extras: p.garcom ? [`Garcom: ${p.garcom}`] : [],
  }
}

export const minutosDesde = (iso: string, agora = Date.now()) =>
  Math.max(0, Math.round((agora - new Date(iso).getTime()) / 60_000))

/** Lançado pelo caixa (açaí, avulso): entra na conta, mas não é pedido de cozinha. */
export const DO_CAIXA = 'Caixa'
export const daCozinha = (p: PedidoMesa) => p.garcom !== DO_CAIXA

/** Pedido de cozinha que acabou de chegar: ainda não imprimiu ou tem menos de `novoMin` minutos. */
export const pedidoNovo = (p: PedidoMesa, agora = Date.now(), novoMin = 2) =>
  !p.cancelado && daCozinha(p) && (!p.impresso || minutosDesde(p.created_at, agora) < novoMin)

export type Situacao = 'novo' | 'ok' | 'atencao' | 'atrasado'

/** Situação da mesa pelo último pedido: chegou agora, ou há quanto tempo (a cor muda com o atraso). */
export function situacaoMesa(
  c: ContaMesa,
  agora = Date.now(),
  limites = { atencao: 10, atrasado: 20 }
): { tipo: Situacao; min: number } {
  const vivos = c.pedidos.filter((p) => !p.cancelado)
  if (!vivos.length) return { tipo: 'ok', min: 0 }
  const ultimo = vivos.reduce((a, p) => (p.created_at > a ? p.created_at : a), vivos[0].created_at)
  const min = minutosDesde(ultimo, agora)
  if (vivos.some((p) => pedidoNovo(p, agora))) return { tipo: 'novo', min }
  return { tipo: min >= limites.atrasado ? 'atrasado' : min >= limites.atencao ? 'atencao' : 'ok', min }
}
