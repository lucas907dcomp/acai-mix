import { describe, expect, it } from 'vitest'
import { itensParaMesa, montarVenda, pagamentoOk, parteEmDinheiro, totalDaVenda, type AcaiPesado, type LinhaAvulso, type Pagamento } from '@/lib/vendaBalcao'

const acai: AcaiPesado = { gramas: 412, precoGrama: 0.05999, casquinha: false, valor: 24.72, fonte: 'scale' }
const coca: LinhaAvulso = { id: 'p-coca', nome: 'Coca lata', preco: 6, qtd: 2 }
const base = { id: 'v1', shift_id: 't1', location_id: 'l1', created_at: '2026-12-08T22:00:00Z' }
const pix: Pagamento = { forma: 'pix', segunda: null, recebido: null }

describe('venda do balcão', () => {
  it('soma açaí e avulsos em centavos', () => {
    expect(totalDaVenda(acai, [coca])).toBe(36.72)
    expect(totalDaVenda(null, [])).toBe(0)
  })

  it('só açaí vira venda de peso, como antes', () => {
    const v = montarVenda(acai, [], pix, base)
    expect(v).toMatchObject({ weight_grams: 412, weight_source: 'scale', price_per_gram: 0.05999, amount: 24.72 })
    expect(v.is_combined).toBeUndefined()
  })

  it('um avulso sozinho vira venda de produto (relatório por produto continua contando)', () => {
    const v = montarVenda(null, [coca], pix, base)
    expect(v).toMatchObject({ product_id: 'p-coca', quantity: 2, amount: 12, weight_grams: 0 })
  })

  it('misturado vira venda conjunta com os itens', () => {
    const v = montarVenda(acai, [coca], pix, base)
    expect(v.is_combined).toBe(true)
    expect(v.combined_items).toHaveLength(2)
    expect(v.amount).toBe(36.72)
  })

  it('troco só sobre a parte em dinheiro', () => {
    const din: Pagamento = { forma: 'cash', segunda: null, recebido: 50 }
    expect(montarVenda(acai, [coca], din, base)).toMatchObject({ amount_received: 50, change_returned: 13.28 })
    const dividido: Pagamento = { forma: 'pix', segunda: { forma: 'cash', valor: 10 }, recebido: 20 }
    expect(parteEmDinheiro(36.72, dividido)).toBe(10)
    const v = montarVenda(acai, [coca], dividido, base)
    expect(v.payment_split).toEqual([{ method: 'pix', amount: 26.72 }, { method: 'cash', amount: 10 }])
    expect(v.change_returned).toBe(10)
  })

  it('não fecha com dinheiro faltando ou divisão impossível', () => {
    expect(pagamentoOk(24.72, { forma: 'cash', segunda: null, recebido: 20 })).toBe(false)
    expect(pagamentoOk(24.72, { forma: 'cash', segunda: null, recebido: null })).toBe(false)
    expect(pagamentoOk(24.72, { forma: 'pix', segunda: { forma: 'pix', valor: 5 }, recebido: null })).toBe(false)
    expect(pagamentoOk(24.72, { forma: 'pix', segunda: { forma: 'debit', valor: 30 }, recebido: null })).toBe(false)
    expect(pagamentoOk(24.72, pix)).toBe(true)
    expect(pagamentoOk(0, pix)).toBe(false)
  })

  it('na mesa: açaí com gramas e casquinha, avulsos com quantidade', () => {
    expect(itensParaMesa({ ...acai, casquinha: true, valor: 27.72 }, [coca])).toEqual([
      { nome: 'Açaí', tamanho: '412 g', qtd: 1, preco: 27.72, obs: 'com casquinha' },
      { nome: 'Coca lata', tamanho: '', qtd: 2, preco: 6, obs: null },
    ])
  })
})
