import type { CSSProperties } from 'react'

// Cores do PDV por marca (fonte única). Cada valor é "R G B" para o Tailwind
// aplicar opacidade (bg-pdv-borda/50). O padrão (açaí) também está no :root
// do index.css; uma loja com locations.pdv_tema troca tudo de uma vez.

type Tema = Record<'fundo' | 'painel' | 'borda' | 'borda2' | 'acento' | 'acento2' | 'suave' | 'destaque', string>

export const TEMAS = {
  // Roxo de sempre do PDV do açaí.
  acai: {
    fundo: '15 7 32',
    painel: '26 11 46',
    borda: '45 21 80',
    borda2: '74 53 112',
    acento: '76 30 140',
    acento2: '93 42 170',
    suave: '157 123 200',
    destaque: '16 185 129',
  },
  // Pepi Burguer: vinho da logo (#7A0B14) no fundo, dourado do pão no destaque.
  pepi: {
    fundo: '20 6 8',
    painel: '35 10 13',
    borda: '66 20 25',
    borda2: '96 36 41',
    acento: '150 22 35',
    acento2: '176 30 44',
    suave: '222 182 140',
    destaque: '242 163 27',
  },
} satisfies Record<string, Tema>

export type NomeTema = keyof typeof TEMAS

export function estiloTema(nome: string | null | undefined): CSSProperties | undefined {
  const t = nome && nome in TEMAS ? TEMAS[nome as NomeTema] : null
  if (!t) return undefined
  return Object.fromEntries(Object.entries(t).map(([k, v]) => [`--pdv-${k}`, v])) as CSSProperties
}

/** Põe o tema no <html> (os diálogos abrem fora do layout). Devolve a limpeza. */
export function aplicarTema(nome: string | null | undefined): () => void {
  const estilo = estiloTema(nome) as Record<string, string> | undefined
  if (!estilo) return () => {}
  const raiz = document.documentElement.style
  for (const [k, v] of Object.entries(estilo)) raiz.setProperty(k, v)
  return () => Object.keys(estilo).forEach((k) => raiz.removeProperty(k))
}
