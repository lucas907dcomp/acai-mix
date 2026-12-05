import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Bike, Check, ChevronDown, Copy, MessageCircle, ShoppingBag, Store, Trash2, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import {
  COLUNAS_CARDAPIO,
  CSS_CARDAPIO,
  brl,
  iniciais,
  tokensDaCor,
  centavos,
  juntarLinha,
  paraBanco,
  temTamanhos,
  type ItemCardapio as Item,
  type Linha,
} from '@/lib/cardapio'
import { pixCopiaECola } from '@/lib/pix'
import { Foto, ItemSheet, Sheet, Stepper } from '@/components/cardapio/Partes'

// Cardápio virtual por loja: /cardapio/<id da loja>. Lê o cardápio e a vitrine
// do banco; o pedido fecha aqui mesmo (fn_pedido_site recalcula o preço) e cai
// na tela Delivery do PDV. O WhatsApp da loja avisa o cliente de cada fase.

const DEMO = 'de000000-0000-4000-8000-000000000001'
const COR_PADRAO = '#5B1A6B'
const PAGAMENTOS = ['Pix', 'Cartão na entrega', 'Dinheiro'] as const

type Loja = {
  nome: string
  logo_url: string | null
  cor: string | null
  whatsapp: string | null
  taxa: number
  info: string | null
}
type Feito = { numero: number; total: number; pagamento: string; pix: string | null }

export default function Cardapio() {
  const { loja: lojaId = DEMO } = useParams()
  const [loja, setLoja] = useState<Loja | null>(null)
  const [itens, setItens] = useState<Item[]>([])
  const [estado, setEstado] = useState<'carregando' | 'ok' | 'fora'>('carregando')
  const [linhas, setLinhas] = useState<Linha[]>([])
  const [aberto, setAberto] = useState<Item | null>(null)
  const [sacola, setSacola] = useState(false)
  const [feito, setFeito] = useState<Feito | null>(null)
  const [verInfo, setVerInfo] = useState(false)
  const [secaoAtiva, setSecaoAtiva] = useState('')
  const secoesRef = useRef<Record<string, HTMLElement | null>>({})

  useEffect(() => {
    let vivo = true
    Promise.all([
      supabase.rpc('fn_cardapio_loja', { loc: lojaId }),
      supabase
        .from('delivery_menu')
        .select(
          COLUNAS_CARDAPIO
        )
        .eq('location_id', lojaId)
        .order('ordem'),
    ]).then(([l, m]) => {
      if (!vivo) return
      const dados = l.data?.[0]
      if (!dados || !m.data?.length) return setEstado('fora')
      setLoja({ ...dados, taxa: Number(dados.taxa) })
      setItens(m.data as unknown as Item[])
      setEstado('ok')
    })
    return () => {
      vivo = false
    }
  }, [lojaId])

  // Extensão de modo escuro (Dark Reader) apagava a cor da marca.
  useEffect(() => {
    const m = document.createElement('meta')
    m.name = 'darkreader-lock'
    document.head.appendChild(m)
    return () => m.remove()
  }, [])
  useEffect(() => {
    if (loja) document.title = `${loja.nome} · Cardápio`
  }, [loja])

  const capa = itens.find((i) => i.foto_url)?.foto_url
  const secoes = useMemo(() => [...new Set(itens.map((i) => i.secao))], [itens])

  // Aba ativa acompanha a rolagem.
  useEffect(() => {
    if (!secoes.length) return
    const obs = new IntersectionObserver(
      (es) =>
        es.forEach(
          (e) => e.isIntersecting && setSecaoAtiva(e.target.getAttribute('data-secao') ?? '')
        ),
      { rootMargin: '-120px 0px -65% 0px' }
    )
    Object.values(secoesRef.current).forEach((el) => el && obs.observe(el))
    return () => obs.disconnect()
  }, [secoes])

  const subtotal = centavos(linhas.reduce((s, l) => s + l.preco * l.qtd, 0))
  const qtdTotal = linhas.reduce((s, l) => s + l.qtd, 0)
  const cor = loja?.cor ?? COR_PADRAO
  const tokens = tokensDaCor(cor)

  function adicionar(l: Omit<Linha, 'chave'>) {
    setLinhas((a) => juntarLinha(a, l))
    setAberto(null)
  }

  function mudarQtd(chave: string, d: number) {
    setLinhas((a) =>
      a.map((x) => (x.chave === chave ? { ...x, qtd: x.qtd + d } : x)).filter((x) => x.qtd > 0)
    )
  }

  if (estado !== 'ok' || !loja) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#FAF7FB] p-8 text-center text-[#5B4A63]">
        {estado === 'carregando' ? (
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#E7DCEB] border-t-[#5B1A6B]" />
        ) : (
          <p className="text-lg font-semibold">Este cardápio não está disponível agora.</p>
        )}
      </div>
    )
  }

  return (
    <div style={tokens} className="min-h-screen bg-[#FAF7FB] pb-32 text-[#2B1630] antialiased">
      <style>{CSS_CARDAPIO}</style>

      <header className="relative overflow-hidden bg-[var(--cor-escura)] px-5 pb-16 pt-10 text-white">
        {capa && (
          <img
            src={capa}
            alt=""
            className="absolute inset-0 h-full w-full scale-110 object-cover blur-[2px]"
          />
        )}
        <div className="absolute inset-0 bg-[linear-gradient(160deg,color-mix(in_oklab,var(--cor)_82%,transparent)_0%,color-mix(in_oklab,var(--cor-escura)_94%,transparent)_100%)]" />
        <div className="cv-boia pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="cv-boia pointer-events-none absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-fuchsia-300/20 blur-3xl [animation-delay:-4s]" />
        <div className="relative mx-auto flex max-w-xl flex-col items-center text-center">
          {loja.logo_url ? (
            <img
              src={loja.logo_url}
              alt=""
              className="h-24 w-24 rounded-full bg-white object-contain p-1.5 shadow-2xl ring-4 ring-white/80"
            />
          ) : (
            <div className="grid h-24 w-24 place-items-center rounded-full bg-white text-3xl font-black tracking-tight text-[var(--cor)] shadow-2xl ring-4 ring-white/40">
              {iniciais(loja.nome)}
            </div>
          )}
          <h1 className="mt-4 text-[34px] font-black leading-none tracking-tight">{loja.nome}</h1>
          <div className="mt-4 flex flex-wrap justify-center gap-2 text-[13px] font-semibold">
            <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">
              <Bike className="h-4 w-4" />{' '}
              {loja.taxa > 0 ? `Entrega ${brl(loja.taxa)}` : 'Entrega ou retirada'}
            </span>
            <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">
              <MessageCircle className="h-4 w-4" /> Peça por aqui
            </span>
          </div>
        </div>
        <svg
          viewBox="0 0 1440 60"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-8 w-full fill-[#FAF7FB]"
        >
          <path d="M0,40 C360,0 1080,80 1440,30 L1440,60 L0,60 Z" />
        </svg>
      </header>

      {loja.info && (
        <div className="mx-auto -mt-6 max-w-xl px-4">
          <button
            onClick={() => setVerInfo((v) => !v)}
            aria-expanded={verInfo}
            className="relative w-full rounded-2xl bg-white px-4 py-3 text-left shadow-[0_6px_24px_-12px_rgba(60,20,70,.35)]"
          >
            <span className="flex items-center justify-between text-sm font-bold text-[var(--cor)]">
              Horários, bairros e entrega
              <ChevronDown
                className={`h-4 w-4 transition-transform ${verInfo ? 'rotate-180' : ''}`}
              />
            </span>
            {verInfo && (
              <p className="mt-2 whitespace-pre-line text-[13.5px] leading-relaxed text-[#5B4A63]">
                {loja.info}
              </p>
            )}
          </button>
        </div>
      )}

      <nav className="sticky top-0 z-10 mt-4 border-b border-[#EFE6F1] bg-[#FAF7FB]/90 backdrop-blur">
        <div className="mx-auto flex max-w-xl gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none]">
          {secoes.map((s) => (
            <button
              key={s}
              onClick={() =>
                secoesRef.current[s]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                (secaoAtiva || secoes[0]) === s
                  ? 'bg-[var(--cor)] text-white shadow-md'
                  : 'bg-white text-[#5B4A63] shadow-sm'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-xl space-y-9 px-4 pt-6">
        {secoes.map((s) => (
          <section
            key={s}
            data-secao={s}
            ref={(el) => {
              secoesRef.current[s] = el
            }}
            className="scroll-mt-20"
          >
            <h2 className="mb-3 text-[22px] font-black tracking-tight">{s}</h2>
            <div className="space-y-3">
              {itens
                .filter((i) => i.secao === s)
                .map((i, n) => {
                  const menor = Math.min(...i.tamanhos.map((t) => t.preco))
                  return (
                    <button
                      key={i.id}
                      onClick={() => setAberto(i)}
                      style={{ animationDelay: `${n * 60}ms` }}
                      className="cv-card group flex w-full items-center gap-4 rounded-3xl bg-white p-3 text-left shadow-[0_2px_14px_-8px_rgba(60,20,70,.3)] transition-transform active:scale-[0.98]"
                    >
                      <div className="min-w-0 flex-1 pl-1">
                        <p className="font-extrabold leading-tight">{i.nome}</p>
                        {i.descricao && (
                          <p className="mt-1 line-clamp-2 text-[13.5px] leading-snug text-[#7A6882]">
                            {i.descricao}
                          </p>
                        )}
                        <p className="mt-2 text-[15px] font-black text-[var(--cor)]">
                          {temTamanhos(i) && (
                            <span className="mr-1 text-xs font-semibold text-[#9A8AA1]">
                              a partir de
                            </span>
                          )}
                          {brl(menor)}
                        </p>
                      </div>
                      <Foto item={i} className="h-24 w-24 shrink-0 rounded-2xl" />
                    </button>
                  )
                })}
            </div>
          </section>
        ))}
      </main>

      {qtdTotal > 0 && !sacola && !aberto && (
        <div className="fixed inset-x-0 bottom-0 z-20 p-4">
          <button
            key={qtdTotal}
            onClick={() => setSacola(true)}
            className="cv-pulo mx-auto flex w-full max-w-xl items-center justify-between rounded-2xl bg-[var(--cor)] px-5 py-4 font-extrabold text-white shadow-[0_12px_30px_-10px_var(--cor)]"
          >
            <span className="flex items-center gap-2.5">
              <span className="relative">
                <ShoppingBag className="h-5 w-5" />
                <span className="absolute -right-2 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-white px-1 text-[10px] text-[var(--cor)]">
                  {qtdTotal}
                </span>
              </span>
              Ver sacola
            </span>
            <span>{brl(subtotal)}</span>
          </button>
        </div>
      )}

      {aberto && (
        <ItemSheet item={aberto} onFechar={() => setAberto(null)} onAdicionar={adicionar} />
      )}
      {sacola && (
        <Sacola
          loja={loja}
          lojaId={lojaId}
          linhas={linhas}
          subtotal={subtotal}
          mudarQtd={mudarQtd}
          onFechar={() => setSacola(false)}
          onFeito={(f) => {
            setLinhas([])
            setSacola(false)
            setFeito(f)
          }}
        />
      )}
      {feito && <Confirmado feito={feito} loja={loja} onFechar={() => setFeito(null)} />}
    </div>
  )
}

function Sacola({
  loja,
  lojaId,
  linhas,
  subtotal,
  mudarQtd,
  onFechar,
  onFeito,
}: {
  loja: Loja
  lojaId: string
  linhas: Linha[]
  subtotal: number
  mudarQtd: (chave: string, d: number) => void
  onFechar: () => void
  onFeito: (f: Feito) => void
}) {
  const [nome, setNome] = useState(() => localStorage.getItem('cv-nome') ?? '')
  const [fone, setFone] = useState(() => localStorage.getItem('cv-fone') ?? '')
  const [retirada, setRetirada] = useState(false)
  const [endereco, setEndereco] = useState(() => localStorage.getItem('cv-endereco') ?? '')
  const [pagamento, setPagamento] = useState<(typeof PAGAMENTOS)[number]>('Pix')
  const [troco, setTroco] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const taxa = retirada ? 0 : loja.taxa
  const total = centavos(subtotal + taxa)
  const digitos = fone.replace(/\D/g, '')
  const falta = !nome.trim()
    ? 'Preencha seu nome'
    : digitos.length < 10
      ? 'Preencha seu WhatsApp com DDD'
      : !retirada && endereco.trim().length < 8
        ? 'Preencha o endereço completo'
        : ''

  useEffect(() => {
    if (!linhas.length) onFechar()
  }, [linhas.length, onFechar])

  async function pedir() {
    setEnviando(true)
    setErro('')
    const { data, error } = await supabase.rpc('fn_pedido_site', {
      p_loja: lojaId,
      p_nome: nome.trim(),
      p_telefone: digitos,
      p_endereco: endereco.trim(),
      p_itens: paraBanco(linhas),
      p_pagamento: pagamento,
      p_troco: Number(troco.replace(',', '.')) || undefined,
      p_retirada: retirada,
    })
    setEnviando(false)
    if (error || !data) {
      setErro(error?.message?.replace(/^.*?: /, '') || 'Não consegui enviar. Tente de novo.')
      return
    }
    localStorage.setItem('cv-nome', nome.trim())
    localStorage.setItem('cv-fone', fone)
    if (!retirada) localStorage.setItem('cv-endereco', endereco.trim())
    const r = data as unknown as { id: string; numero: number; total: number; pix_chave: string | null; pix_nome: string | null; pix_cidade: string | null }
    // Confirmação no WhatsApp do cliente; falhar aqui não desfaz o pedido.
    supabase.functions.invoke('delivery-agente', { body: { confirmar_site: r.id } }).catch(() => {})
    onFeito({
      numero: r.numero,
      total: Number(r.total),
      pagamento,
      pix: r.pix_chave
        ? pixCopiaECola({ chave: r.pix_chave, nome: r.pix_nome ?? loja.nome, cidade: r.pix_cidade ?? 'BRASIL', valor: Number(r.total), txid: `PED${r.numero}` })
        : null,
    })
  }

  const campo =
    'w-full rounded-2xl border-2 border-[#EFE6F1] px-4 py-3 text-[15px] placeholder:text-[#B3A5B8] focus:border-[var(--cor)] focus:outline-none'
  const opcao = (on: boolean) =>
    `flex items-center justify-center gap-2 rounded-2xl px-2 py-3 text-[13.5px] font-bold transition-colors ${
      on ? 'bg-[var(--cor)] text-white' : 'bg-[var(--cor-clara)] text-[#4A3352]'
    }`

  return (
    <Sheet onFechar={onFechar} titulo="Sua sacola">
      <div className="flex items-center justify-between px-5 pb-2 pt-5">
        <h2 className="text-2xl font-black tracking-tight">Sua sacola</h2>
        <button
          onClick={onFechar}
          aria-label="Fechar"
          className="grid h-10 w-10 place-items-center rounded-full bg-[var(--cor-clara)]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="space-y-5 overflow-y-auto px-5 pb-4">
        <ul className="divide-y divide-[#F2EAF3]">
          {linhas.map((l) => (
            <li key={l.chave} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-bold leading-tight">
                  {l.nome}
                  {l.tamanho && <span className="font-semibold text-[#7A6882]"> · {l.tamanho}</span>}
                </p>
                {l.opcoes.length > 0 && <p className="text-[13px] text-[#7A6882]">{l.opcoes.join(', ')}</p>}
                {l.obs && <p className="text-[13px] italic text-[#7A6882]">{l.obs}</p>}
                <p className="mt-1 text-sm font-black text-[var(--cor)]">{brl(l.preco * l.qtd)}</p>
              </div>
              <div className="flex items-center gap-1">
                {l.qtd === 1 && (
                  <button
                    onClick={() => mudarQtd(l.chave, -1)}
                    aria-label={`Remover ${l.nome}`}
                    className="grid h-9 w-9 place-items-center text-[#9A8AA1]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
                <Stepper qtd={l.qtd} min={0} onMenos={() => mudarQtd(l.chave, -1)} onMais={() => mudarQtd(l.chave, 1)} />
              </div>
            </li>
          ))}
        </ul>

        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => setRetirada(false)} aria-pressed={!retirada} className={opcao(!retirada)}>
            <Bike className="h-4 w-4" /> Entrega
          </button>
          <button onClick={() => setRetirada(true)} aria-pressed={retirada} className={opcao(retirada)}>
            <Store className="h-4 w-4" /> Retirar na loja
          </button>
        </div>

        <div className="space-y-3">
          <input className={campo} placeholder="Seu nome" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value.slice(0, 80))} />
          <input
            className={campo}
            placeholder="WhatsApp com DDD"
            inputMode="tel"
            autoComplete="tel"
            value={fone}
            onChange={(e) => setFone(e.target.value.slice(0, 20))}
          />
          {!retirada && (
            <textarea
              className={campo}
              rows={2}
              placeholder="Endereço: rua, número, bairro e referência"
              value={endereco}
              onChange={(e) => setEndereco(e.target.value.slice(0, 300))}
            />
          )}
          <div className="grid grid-cols-3 gap-2">
            {PAGAMENTOS.map((p) => (
              <button key={p} onClick={() => setPagamento(p)} aria-pressed={pagamento === p} className={opcao(pagamento === p)}>
                {retirada && p === 'Cartão na entrega' ? 'Cartão' : p}
              </button>
            ))}
          </div>
          {pagamento === 'Dinheiro' && (
            <input
              className={campo}
              inputMode="decimal"
              placeholder="Troco para quanto? (opcional)"
              value={troco}
              onChange={(e) => setTroco(e.target.value.slice(0, 12))}
            />
          )}
        </div>

        <div className="space-y-1.5 rounded-2xl bg-[var(--cor-clara)] p-4 text-[15px]">
          <p className="flex justify-between">
            <span>Subtotal</span>
            <span>{brl(subtotal)}</span>
          </p>
          <p className="flex justify-between">
            <span>Entrega</span>
            <span>{retirada ? 'Retirada' : taxa > 0 ? brl(taxa) : 'Grátis'}</span>
          </p>
          <p className="flex justify-between pt-1 text-lg font-black">
            <span>Total</span>
            <span className="text-[var(--cor)]">{brl(total)}</span>
          </p>
        </div>
      </div>
      <div className="border-t border-[#F2EAF3] p-4">
        {erro && <p className="mb-2 text-center text-[13.5px] font-semibold text-red-600">{erro}</p>}
        <button
          onClick={pedir}
          disabled={!!falta || enviando}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--cor)] py-4 text-[17px] font-extrabold text-white transition-opacity disabled:opacity-40"
        >
          {enviando ? 'Enviando…' : `Fazer pedido · ${brl(total)}`}
        </button>
        {falta && <p className="mt-2 text-center text-[13px] text-[#9A8AA1]">{falta}</p>}
      </div>
    </Sheet>
  )
}

function Confirmado({ feito, loja, onFechar }: { feito: Feito; loja: Loja; onFechar: () => void }) {
  const [copiado, setCopiado] = useState(false)
  return (
    <Sheet onFechar={onFechar} titulo="Pedido recebido">
      <div className="space-y-5 overflow-y-auto p-6 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#1FAF5A] text-white shadow-lg">
          <Check className="h-9 w-9" strokeWidth={3} />
        </div>
        <div>
          <h2 className="text-2xl font-black tracking-tight">Pedido #{feito.numero} recebido!</h2>
          <p className="mt-1 text-[15px] text-[#7A6882]">
            Total {brl(feito.total)} · {feito.pagamento}
          </p>
        </div>
        {feito.pix && (
          <div className="space-y-2 rounded-2xl bg-[var(--cor-clara)] p-4 text-left">
            <p className="text-sm font-extrabold">Pague com Pix copia e cola</p>
            <p className="break-all rounded-xl bg-white p-3 font-mono text-[11px] leading-snug text-[#5B4A63]">{feito.pix}</p>
            <button
              onClick={() => {
                navigator.clipboard.writeText(feito.pix!).then(() => setCopiado(true))
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--cor)] py-3 font-extrabold text-white"
            >
              {copiado ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
              {copiado ? 'Copiado! Cole no app do banco' : 'Copiar código Pix'}
            </button>
          </div>
        )}
        <p className="flex items-center justify-center gap-2 text-[14.5px] text-[#5B4A63]">
          <MessageCircle className="h-5 w-5 text-[#1FAF5A]" />
          Você recebe cada etapa no seu WhatsApp.
        </p>
        <button onClick={onFechar} className="w-full rounded-2xl bg-[var(--cor-clara)] py-3 font-bold text-[var(--cor)]">
          Voltar ao cardápio de {loja.nome}
        </button>
      </div>
    </Sheet>
  )
}
