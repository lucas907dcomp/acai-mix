// Peças do cardápio usadas pelo cliente (/cardapio) e pelo garçom (/garcom).
// Cores vêm das variáveis --cor, --cor-clara, --cor-media de quem usa.
import { useEffect, useState } from 'react'
import { Minus, Plus, X } from 'lucide-react'
import {
  brl,
  centavos,
  iniciais,
  precoUnit,
  temTamanhos,
  type ItemCardapio,
  type Linha,
} from '@/lib/cardapio'

export function Foto({ item, className }: { item: ItemCardapio; className: string }) {
  if (item.foto_url)
    return <img src={item.foto_url} alt="" loading="lazy" className={`${className} object-cover`} />
  return (
    <div
      className={`${className} relative grid place-items-center overflow-hidden bg-[radial-gradient(circle_at_30%_25%,var(--cor-media),var(--cor-clara)_70%)]`}
    >
      <span className="absolute -bottom-3 -right-3 h-12 w-12 rounded-full bg-[var(--cor)] opacity-15" />
      <span className="text-2xl font-black tracking-tight text-[var(--cor)] opacity-80">
        {iniciais(item.nome) || item.nome[0]}
      </span>
    </div>
  )
}

export function Sheet({
  onFechar,
  titulo,
  children,
}: {
  onFechar: () => void
  titulo: string
  children: React.ReactNode
}) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onFechar()
    document.addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', esc)
      document.body.style.overflow = ''
    }
  }, [onFechar])
  return (
    <div
      className="cv-veu fixed inset-0 z-30 flex items-end bg-[#1A0B1E]/50 backdrop-blur-[2px]"
      onClick={onFechar}
    >
      <div
        role="dialog"
        aria-label={titulo}
        onClick={(e) => e.stopPropagation()}
        className="cv-sheet mx-auto flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-[28px] bg-white text-[#2B1630]"
      >
        {children}
      </div>
    </div>
  )
}

export function Stepper({
  qtd,
  onMenos,
  onMais,
  min = 1,
}: {
  qtd: number
  onMenos: () => void
  onMais: () => void
  min?: number
}) {
  return (
    <div className="flex items-center gap-1 rounded-full bg-[var(--cor-clara)] p-1">
      <button
        onClick={onMenos}
        disabled={qtd <= min}
        aria-label="Menos"
        className="grid h-9 w-9 place-items-center rounded-full bg-white text-[var(--cor)] disabled:opacity-40"
      >
        <Minus className="h-4 w-4" />
      </button>
      <span className="w-7 text-center font-black">{qtd}</span>
      <button
        onClick={onMais}
        aria-label="Mais"
        className="grid h-9 w-9 place-items-center rounded-full bg-[var(--cor)] text-white"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  )
}

const rotulo = 'mb-2 flex w-full items-baseline justify-between text-sm font-extrabold uppercase tracking-wide text-[#9A8AA1]'
const chip = (on: boolean) =>
  `rounded-full px-4 py-2 text-sm font-semibold transition-all active:scale-95 ${
    on ? 'bg-[var(--cor)] text-white shadow' : 'bg-[var(--cor-clara)] text-[#4A3352]'
  }`

export function ItemSheet({
  item,
  onFechar,
  onAdicionar,
  dicaObs = 'Ex.: sem cebola, bem passado',
}: {
  item: ItemCardapio
  onFechar: () => void
  onAdicionar: (l: Omit<Linha, 'chave'>) => void
  dicaObs?: string
}) {
  // Com vários tamanhos, o cliente escolhe (como no Caju): nada marcado de início.
  const [tam, setTam] = useState(temTamanhos(item) ? null : item.tamanhos[0])
  const [escolhidas, setEscolhidas] = useState<string[]>([])
  const [qtd, setQtd] = useState(1)
  const [obs, setObs] = useState('')
  const inclusos = item.acomp_inclusos ?? 0
  const acomps = escolhidas.filter((e) => item.acomp_opcoes?.includes(e))
  const base = tam ?? item.tamanhos[0]
  const unit = precoUnit(item, base, escolhidas)

  function alternar(nome: string, grupo?: { max: number; opcoes: { nome: string }[] }) {
    setEscolhidas((x) => {
      if (x.includes(nome)) return x.filter((y) => y !== nome)
      if (grupo?.max === 1) {
        // Escolha única: troca a marcada do grupo.
        const doGrupo = grupo.opcoes.map((o) => o.nome)
        return [...x.filter((y) => !doGrupo.includes(y)), nome]
      }
      if (grupo && grupo.opcoes.filter((o) => x.includes(o.nome)).length >= grupo.max) return x
      return [...x, nome]
    })
  }

  return (
    <Sheet onFechar={onFechar} titulo={item.nome}>
      <div className="overflow-y-auto">
        <div className="relative">
          <Foto item={item} className="h-52 w-full" />
          <button
            onClick={onFechar}
            aria-label="Fechar"
            className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/90 shadow"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-6 p-5">
          <div>
            <h2 className="text-2xl font-black tracking-tight">{item.nome}</h2>
            {item.descricao && (
              <p className="mt-1 text-[14.5px] leading-snug text-[#7A6882]">{item.descricao}</p>
            )}
          </div>

          {temTamanhos(item) && (
            <fieldset>
              <legend className={rotulo}>
                Escolha o tamanho
                <span className="rounded-full bg-[var(--cor)] px-2 py-0.5 text-[10px] text-white">obrigatório</span>
              </legend>
              <div className={`grid gap-2 ${item.tamanhos.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
                {item.tamanhos.map((t) => {
                  const on = t.nome === tam?.nome
                  return (
                    <button
                      key={t.nome}
                      onClick={() => setTam(t)}
                      aria-pressed={on}
                      className={`rounded-2xl border-2 px-2 py-3 text-center transition-all ${
                        on ? 'border-[var(--cor)] bg-[var(--cor-clara)] shadow-sm' : 'border-[#EFE6F1]'
                      }`}
                    >
                      <span className="block text-[13px] font-bold">{t.nome}</span>
                      <span className="mt-0.5 block text-sm font-black text-[var(--cor)]">{brl(t.preco)}</span>
                    </button>
                  )
                })}
              </div>
            </fieldset>
          )}

          {(item.grupos ?? []).map((g) => {
            const n = g.opcoes.filter((o) => escolhidas.includes(o.nome)).length
            return (
              <fieldset key={g.nome}>
                <legend className={rotulo}>
                  {g.nome}
                  <span className="text-xs font-semibold normal-case tracking-normal">
                    {g.max === 1 ? 'opcional · escolha 1' : `opcional · ${n} de ${g.max}`}
                  </span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {g.opcoes.map((o) => {
                    const on = escolhidas.includes(o.nome)
                    return (
                      <button key={o.nome} onClick={() => alternar(o.nome, g)} aria-pressed={on} className={chip(on)}>
                        {o.nome}
                        {Number(o.preco) > 0 && <span className="ml-1 opacity-80">+{brl(Number(o.preco))}</span>}
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            )
          })}

          {!!item.acomp_opcoes?.length && (
            <fieldset>
              <legend className={rotulo}>
                Acompanhamentos
                <span className="text-xs font-semibold normal-case tracking-normal">
                  {Math.min(acomps.length, inclusos)} de {inclusos} inclusos
                  {Number(item.acomp_extra) > 0 && ` · extra ${brl(Number(item.acomp_extra))}`}
                </span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {item.acomp_opcoes.map((a) => {
                  const on = acomps.includes(a)
                  const pago = on && acomps.indexOf(a) >= inclusos
                  return (
                    <button key={a} onClick={() => alternar(a)} aria-pressed={on} className={chip(on)}>
                      {a}
                      {pago && <span className="ml-1 opacity-80">+{brl(Number(item.acomp_extra))}</span>}
                    </button>
                  )
                })}
              </div>
            </fieldset>
          )}

          <label className="block">
            <span className={rotulo}>Alguma observação?</span>
            <input
              value={obs}
              onChange={(e) => setObs(e.target.value.slice(0, 120))}
              placeholder={dicaObs}
              className="w-full rounded-2xl border-2 border-[#EFE6F1] px-4 py-3 text-[15px] focus:border-[var(--cor)] focus:outline-none"
            />
          </label>
        </div>
      </div>

      <div className="flex items-center gap-3 border-t border-[#F2EAF3] p-4">
        <Stepper qtd={qtd} onMenos={() => setQtd((q) => q - 1)} onMais={() => setQtd((q) => q + 1)} />
        <button
          disabled={!tam}
          onClick={() =>
            tam &&
            onAdicionar({
              itemId: item.id,
              nome: item.nome,
              tamanho: temTamanhos(item) ? tam.nome : '',
              opcoes: escolhidas,
              obs: obs.trim(),
              preco: unit,
              qtd,
            })
          }
          className="flex flex-1 items-center justify-between rounded-2xl bg-[var(--cor)] px-5 py-3.5 font-extrabold text-white transition-opacity active:scale-[0.99] disabled:opacity-50"
        >
          <span>{tam ? 'Adicionar' : 'Escolha o tamanho'}</span>
          {tam && <span>{brl(centavos(unit * qtd))}</span>}
        </button>
      </div>
    </Sheet>
  )
}

