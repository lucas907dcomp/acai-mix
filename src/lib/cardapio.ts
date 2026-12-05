import type { CSSProperties } from 'react'

// Cardápio da loja (delivery_menu): tipos e preço para mostrar na tela.
// O preço que vale é o do banco (fn_preco_item); esta conta é a mesma, só
// para o cliente e o garçom verem o valor antes de mandar.

export type Tamanho = { nome: string; preco: number }
export type Opcao = { nome: string; preco: number }
/** Grupo de opções com preço próprio (queijo, porções extras). */
export type Grupo = { nome: string; max: number; opcoes: Opcao[] }

export type ItemCardapio = {
  id: string
  secao: string
  nome: string
  descricao: string | null
  tamanhos: Tamanho[]
  foto_url: string | null
  acomp_inclusos: number | null
  acomp_extra: number | null
  acomp_opcoes: string[] | null
  grupos: Grupo[] | null
}

/** Linha da sacola/comanda: o que vai para fn_pedido_site e fn_lancar_mesa. */
export type Linha = {
  chave: string
  itemId: string
  nome: string
  tamanho: string
  opcoes: string[]
  obs: string
  preco: number
  qtd: number
}

export const COLUNAS_CARDAPIO =
  'id, secao, nome, descricao, tamanhos, foto_url, acomp_inclusos, acomp_extra, acomp_opcoes, grupos'

export const centavos = (v: number) => Math.round(v * 100) / 100
export const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const temTamanhos = (i: ItemCardapio) => i.tamanhos.length > 1

/** Mesma conta de fn_preco_item: grupos somam o preço de cada opção; açaí de montar cobra o extra acima dos inclusos. */
export function precoUnit(i: ItemCardapio, t: Tamanho, escolhidas: string[]): number {
  let preco = t.preco
  for (const g of i.grupos ?? []) {
    for (const o of g.opcoes) if (escolhidas.includes(o.nome)) preco += Number(o.preco)
  }
  if (i.acomp_opcoes?.length) {
    const n = escolhidas.filter((e) => i.acomp_opcoes!.includes(e)).length
    preco += Math.max(0, n - (i.acomp_inclusos ?? 0)) * Number(i.acomp_extra ?? 0)
  }
  return centavos(preco)
}

/** Linhas iguais (item, tamanho, opções, obs) somam quantidade. */
export function juntarLinha(linhas: Linha[], l: Omit<Linha, 'chave'>): Linha[] {
  const chave = [l.itemId, l.tamanho, [...l.opcoes].sort().join('+'), l.obs].join('|')
  return linhas.some((x) => x.chave === chave)
    ? linhas.map((x) => (x.chave === chave ? { ...x, qtd: x.qtd + l.qtd } : x))
    : [...linhas, { ...l, chave }]
}

/** Formato que as funções do banco recebem. */
export const paraBanco = (linhas: Linha[]) =>
  linhas.map((l) => ({ item_id: l.itemId, tamanho: l.tamanho, opcoes: l.opcoes, qtd: l.qtd, obs: l.obs }))

export const iniciais = (s: string) =>
  s
    .split(/\s+/)
    .filter((p) => p.length > 2)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()

/** Animações das folhas e cartões; vai num <style> de quem usa. */
export const CSS_CARDAPIO = `
@keyframes cv-sobe { from { transform: translateY(100%) } to { transform: none } }
@keyframes cv-fade { from { opacity: 0 } to { opacity: 1 } }
@keyframes cv-entra { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: none } }
@keyframes cv-pulo { 0%,100% { transform: scale(1) } 40% { transform: scale(1.06) } }
@keyframes cv-boia { 0%,100% { transform: translate(0,0) } 50% { transform: translate(12px,-10px) } }
.cv-sheet { animation: cv-sobe .32s cubic-bezier(.2,.9,.3,1) }
.cv-veu { animation: cv-fade .2s ease-out }
.cv-card { animation: cv-entra .45s ease-out both }
.cv-pulo { animation: cv-pulo .35s ease-out }
.cv-boia { animation: cv-boia 9s ease-in-out infinite }
@media (prefers-reduced-motion: reduce) { .cv-sheet,.cv-veu,.cv-card,.cv-pulo,.cv-boia { animation: none } }
`

/** Variáveis de cor a partir da cor da marca. */
export const tokensDaCor = (cor: string) =>
  ({
    '--cor': cor,
    '--cor-escura': `color-mix(in oklab, ${cor} 70%, black)`,
    '--cor-clara': `color-mix(in oklab, ${cor} 9%, white)`,
    '--cor-media': `color-mix(in oklab, ${cor} 22%, white)`,
  }) as CSSProperties
