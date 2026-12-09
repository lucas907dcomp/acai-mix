import { describe, expect, it } from 'vitest'
import { contasPorMesa, pedidoNovo, situacaoMesa, type PedidoMesa } from '@/lib/mesas'

const agora = Date.parse('2026-12-08T21:00:00Z')
const haMin = (m: number) => new Date(agora - m * 60_000).toISOString()
const pedido = (mesa: string, min: number, extra: Partial<PedidoMesa> = {}): PedidoMesa => ({
  id: `${mesa}-${min}`, numero: 1, mesa, itens: [], total: 10, garcom: null,
  impresso: true, cancelado: false, created_at: haMin(min), ...extra,
})
const sit = (...ps: PedidoMesa[]) => situacaoMesa([...contasPorMesa(ps).values()][0], agora)

describe('situação da mesa', () => {
  it('pedido sem imprimir ou de agora é novo', () => {
    expect(pedidoNovo(pedido('1', 30, { impresso: false }), agora)).toBe(true)
    expect(pedidoNovo(pedido('1', 1), agora)).toBe(true)
    expect(pedidoNovo(pedido('1', 5), agora)).toBe(false)
    expect(pedidoNovo(pedido('1', 1, { cancelado: true }), agora)).toBe(false)
    // Açaí lançado pelo caixa não é pedido de cozinha: não pisca como novo.
    expect(pedidoNovo(pedido('1', 0, { garcom: 'Caixa' }), agora)).toBe(false)
  })
  it('cor muda com o tempo desde o último pedido', () => {
    expect(sit(pedido('2', 5))).toEqual({ tipo: 'ok', min: 5 })
    expect(sit(pedido('2', 12))).toEqual({ tipo: 'atencao', min: 12 })
    expect(sit(pedido('2', 40), pedido('2', 25))).toEqual({ tipo: 'atrasado', min: 25 })
    expect(sit(pedido('2', 40), pedido('2', 1)).tipo).toBe('novo')
  })
  it('pedido cancelado não conta', () => {
    expect(sit(pedido('3', 30), pedido('3', 1, { cancelado: true }))).toEqual({ tipo: 'atrasado', min: 30 })
  })
})
