import { describe, expect, it } from 'vitest'
import { crc16, pixCopiaECola } from '@/lib/pix'
import { juntarLinha, precoUnit, type ItemCardapio } from '@/lib/cardapio'

const pepinho: ItemCardapio = {
  id: 'p', secao: 'Hambúrgueres', nome: 'Pepinho', descricao: null, foto_url: null,
  tamanhos: [{ nome: 'Blend 90g', preco: 22 }, { nome: 'Blend 180g', preco: 24 }],
  acomp_inclusos: null, acomp_extra: null, acomp_opcoes: null,
  grupos: [
    { nome: 'Queijo', max: 1, opcoes: [{ nome: 'Cheddar', preco: 0 }] },
    { nome: 'Porções extras', max: 10, opcoes: [{ nome: 'Bacon de pernil', preco: 8 }, { nome: 'Ovo caipira', preco: 3 }] },
  ],
}

describe('preço do cardápio (igual a fn_preco_item)', () => {
  it('soma o preço de cada opção dos grupos', () => {
    expect(precoUnit(pepinho, pepinho.tamanhos[1], ['Cheddar', 'Bacon de pernil', 'Ovo caipira'])).toBe(35)
  })
  it('açaí de montar cobra só o que passa dos inclusos', () => {
    const acai = { ...pepinho, grupos: null, acomp_inclusos: 4, acomp_extra: 2.5, acomp_opcoes: ['a', 'b', 'c', 'd', 'e', 'f'] }
    expect(precoUnit(acai, { nome: 'M', preco: 19.9 }, ['a', 'b', 'c', 'd', 'e', 'f'])).toBe(24.9)
  })
  it('mesma escolha em outra ordem soma quantidade', () => {
    const base = { itemId: 'p', nome: 'Pepinho', tamanho: 'Blend 90g', obs: '', preco: 30, qtd: 1 }
    const um = juntarLinha([], { ...base, opcoes: ['Cheddar', 'Ovo caipira'] })
    expect(juntarLinha(um, { ...base, opcoes: ['Ovo caipira', 'Cheddar'] })).toHaveLength(1)
  })
})

describe('Pix copia e cola', () => {
  it('CRC16 do vetor de referência', () => {
    expect(crc16('123456789')).toBe('29B1')
  })
  it('monta o BR Code com valor e CRC válido', () => {
    const c = pixCopiaECola({ chave: '+5579999990000', nome: 'Pepi Burguer', cidade: 'Aracaju', valor: 35 })
    expect(c).toContain('br.gov.bcb.pix0114+5579999990000')
    expect(c).toContain('540535.00')
    expect(c.slice(-4)).toBe(crc16(c.slice(0, -4)))
  })
})
