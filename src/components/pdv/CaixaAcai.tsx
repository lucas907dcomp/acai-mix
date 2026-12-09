// Coluna do Rei do Açaí no caixa da Pepi: pesa, junta avulsos e cobra numa folha
// que sobe com a forma de pagamento. Com uma mesa tocada à direita, o mesmo botão
// lança tudo na conta da mesa (o garçom cobra junto no celular).
import { useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowsClockwiseIcon,
  BankIcon,
  CheckIcon,
  CreditCardIcon,
  IceCreamIcon,
  MoneyIcon,
  QrCodeIcon,
  XIcon,
} from '@phosphor-icons/react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useScaleStore } from '@/stores/scaleStore'
import { useSaleStore } from '@/stores/saleStore'
import { useShiftStore } from '@/stores/shiftStore'
import { useAuthStore } from '@/stores/authStore'
import { useReconnectSerial } from '@/hooks/useScale'
import { usePricePerGram } from '@/hooks/usePricePerGram'
import { useCasquinhaPrice } from '@/hooks/useCasquinhaPrice'
import { usePdvProducts } from '@/hooks/usePdvProducts'
import { calcSaleAmount } from '@/constants/pricing'
import { brl } from '@/lib/cardapio'
import { getQuickValues } from '@/lib/quickValues'
import { rotuloMesa } from '@/lib/mesas'
import { salvarVenda } from '@/lib/salvarVenda'
import {
  itensParaMesa,
  montarVenda,
  pagamentoOk,
  parteEmDinheiro,
  totalDaVenda,
  type AcaiPesado,
  type LinhaAvulso,
} from '@/lib/vendaBalcao'
import { estiloTema } from '@/lib/temas'
import { caixaAcai as t } from '@/content/caixa'
import { fetchShiftSales, ShiftSalesContent } from './ShiftSalesTable'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { PaymentMethod, SaleWithProduct } from '@/types'

const FORMAS: { forma: PaymentMethod; nome: string; Icone: typeof QrCodeIcon }[] = [
  { forma: 'pix', nome: 'Pix', Icone: QrCodeIcon },
  { forma: 'credit', nome: 'Crédito', Icone: CreditCardIcon },
  { forma: 'debit', nome: 'Débito', Icone: BankIcon },
  { forma: 'cash', nome: 'Dinheiro', Icone: MoneyIcon },
]
const nomeForma = (f: string) => FORMAS.find((x) => x.forma === f)?.nome ?? f
const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
const valor = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function descreverVenda(v: SaleWithProduct) {
  if (v.is_combined) return v.combined_order_name ?? t.conjunta
  if (v.products?.product_type === 'unit') return `${v.quantity ?? 1} ${v.products.name}`
  return `Açaí ${v.weight_grams} g`
}

const lilas = 'text-[#D6B4FF]'
const pilula = 'rounded-full border border-white/10 px-3 py-1.5 text-white/70 transition-colors hover:border-white/30 hover:text-white'

/** Valor digitado em centavos ("2750" = R$ 27,50), como o modo manual de sempre. */
function ValorDigitado({ aoConfirmar }: { aoConfirmar: (reais: number) => void }) {
  const [digitos, setDigitos] = useState('')
  const reais = parseInt(digitos || '0', 10) / 100
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (reais <= 0 || reais > 10_000) return toast.error(t.valorInvalido)
        aoConfirmar(reais)
        setDigitos('')
      }}
    >
      <label htmlFor="valor-acai" className="text-sm text-white/45">
        {t.valorDaVenda}
      </label>
      <div className="mt-1 flex items-center gap-3">
        <input
          id="valor-acai"
          autoFocus
          inputMode="numeric"
          value={`R$ ${valor(reais)}`}
          onChange={(e) => {
            const ie = e.nativeEvent as InputEvent
            if (ie.inputType?.startsWith('delete')) setDigitos((d) => d.slice(0, -1))
            else if (/^\d$/.test(ie.data ?? '')) setDigitos((d) => (d.length >= 7 ? d : d + ie.data))
          }}
          className="min-w-0 flex-1 bg-transparent font-fraunces text-[clamp(40px,4.5vw,64px)] font-extrabold leading-none tabular-nums caret-[#D6B4FF] outline-none"
        />
        <button className="shrink-0 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20">{t.ok}</button>
      </div>
    </form>
  )
}

export function CaixaAcai({ mesaAlvo, limparMesa }: { mesaAlvo: string | null; limparMesa: () => void }) {
  const qc = useQueryClient()
  const peso = useScaleStore((s) => s.currentWeightGrams)
  const providerType = useScaleStore((s) => s.providerType)
  const conectada = useScaleStore((s) => s.isConnected)
  const umEnvio = useScaleStore((s) => !!s.provider?.singleShot)
  const manualOverride = useScaleStore((s) => s.manualOverride)
  const setManualOverride = useScaleStore((s) => s.setManualOverride)
  const { reconnectSerial } = useReconnectSerial()
  const capturado = useSaleStore((s) => s.capturedWeightGrams)
  const valorCapturado = useSaleStore((s) => s.amount)
  const casquinha = useSaleStore((s) => s.hasCasquinha)
  const { data: precoGrama } = usePricePerGram()
  const precoCasquinha = useCasquinhaPrice()
  const { data: produtos = [] } = usePdvProducts()
  const turno = useShiftStore((s) => s.activeShift)
  const loja = useAuthStore((s) => s.profile?.location_id)

  const [avulsos, setAvulsos] = useState<LinhaAvulso[]>([])
  const [folha, setFolha] = useState(false)
  const [forma, setForma] = useState<PaymentMethod>('pix')
  const [recebido, setRecebido] = useState<number | null>(null)
  const [dividir, setDividir] = useState<{ forma: PaymentMethod; valor: number } | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [todas, setTodas] = useState(false)

  const manual = providerType === 'manual' || manualOverride
  const digitando = manual && valorCapturado === null

  // Açaí da venda: o que foi capturado, ou o peso ao vivo da balança.
  const acai: AcaiPesado | null = useMemo(() => {
    if (capturado !== null && valorCapturado !== null && precoGrama)
      return { gramas: capturado, precoGrama, casquinha, valor: valorCapturado, fonte: manual ? 'manual' : 'scale' }
    if (!manual && peso && peso > 0 && precoGrama)
      return { gramas: peso, precoGrama, casquinha, valor: calcSaleAmount(peso, precoGrama, casquinha, precoCasquinha), fonte: 'scale' }
    return null
  }, [capturado, valorCapturado, precoGrama, casquinha, manual, peso, precoCasquinha])

  const total = totalDaVenda(acai, avulsos)
  const pagamento = { forma, segunda: dividir, recebido }
  const dinheiro = parteEmDinheiro(total, pagamento)

  const { data: vendas = [] } = useQuery({
    queryKey: ['shift-sales', turno?.id],
    queryFn: () => fetchShiftSales(turno!.id),
    enabled: !!turno?.id,
  })

  function adicionar(p: { id: string; name: string; unit_price: number | null }) {
    setAvulsos((ls) => {
      const ja = ls.find((l) => l.id === p.id)
      if (ja) return ls.map((l) => (l === ja ? { ...l, qtd: l.qtd + 1 } : l))
      return [...ls, { id: p.id, nome: p.name, preco: Number(p.unit_price ?? 0), qtd: 1 }]
    })
  }

  function limpar() {
    useSaleStore.getState().reset()
    useScaleStore.getState().consumeWeight()
    setAvulsos([])
    setFolha(false)
    setForma('pix')
    setRecebido(null)
    setDividir(null)
  }

  /** Congela o peso ao vivo antes de cobrar ou lançar: o valor cobrado é o que está na tela. */
  function acaiFinal(): AcaiPesado | null {
    if (acai && capturado === null) {
      useSaleStore.getState().captureWeight(acai.gramas, acai.precoGrama)
      const s = useSaleStore.getState()
      return { ...acai, valor: s.amount ?? acai.valor }
    }
    return acai
  }

  function cobrar() {
    if (total <= 0) return toast.info(t.nadaParaCobrar)
    acaiFinal()
    setFolha(true)
  }

  async function confirmar() {
    if (!turno || !loja || enviando || !pagamentoOk(total, pagamento)) return
    setEnviando(true)
    const venda = montarVenda(acaiFinal(), avulsos, pagamento, {
      id: crypto.randomUUID(),
      shift_id: turno.id,
      location_id: loja,
      created_at: new Date().toISOString(),
    })
    const ok = await salvarVenda(venda)
    setEnviando(false)
    if (ok) limpar()
  }

  async function lancarNaMesa() {
    if (!mesaAlvo || enviando) return
    if (total <= 0) return toast.info(t.nadaParaLancar)
    setEnviando(true)
    const { error } = await supabase.rpc('fn_lancar_mesa_caixa', {
      p_mesa: mesaAlvo,
      p_itens: itensParaMesa(acaiFinal(), avulsos) as unknown as never,
    })
    setEnviando(false)
    if (error) return toast.error(error.message || t.semInternet)
    toast.success(t.lancado(brl(total), rotuloMesa(mesaAlvo)))
    qc.invalidateQueries({ queryKey: ['mesa-pedidos'] })
    limpar()
    limparMesa()
  }

  function pesarDeNovo() {
    if (umEnvio) return toast.info(t.apertarP)
    if (peso && peso > 0 && precoGrama) useSaleStore.getState().captureWeight(peso, precoGrama)
    else useSaleStore.getState().reset()
  }

  // Teclado: Enter cobra/confirma/lança, Esc fecha ou limpa, C casquinha, 1-4 forma na folha, B balança.
  const teclas = { cobrar, confirmar, lancarNaMesa, limpar, folha, mesaAlvo, reconnectSerial }
  useEffect(() => {
    function aoTeclar(e: KeyboardEvent) {
      const alvo = e.target as HTMLElement
      if (/input|textarea|select/i.test(alvo.tagName) || document.querySelector('[role="dialog"]')) return
      // Em botão o Enter já clica nele: tratar aqui de novo cobraria duas vezes.
      if (e.key === 'Enter' && alvo.tagName === 'BUTTON') return
      const k = teclas
      if (e.key === 'Enter') {
        e.preventDefault()
        if (k.folha) k.confirmar()
        else if (k.mesaAlvo) k.lancarNaMesa()
        else k.cobrar()
      } else if (e.key === 'Escape') {
        if (k.folha) setFolha(false)
        else k.limpar()
      } else if (e.key === 'c' || e.key === 'C') useSaleStore.getState().toggleCasquinha()
      else if ((e.key === 'b' || e.key === 'B') && !k.folha) k.reconnectSerial()
      else if (k.folha && FORMAS[Number(e.key) - 1]) setForma(FORMAS[Number(e.key) - 1].forma)
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  })

  const statusBalanca =
    providerType === 'manual'
      ? { txt: t.semBalanca, cor: 'text-amber-300' }
      : conectada
        ? { txt: t.balanca, cor: 'text-emerald-300' }
        : { txt: t.balancaDesligada, cor: 'text-[#FF8A7A]' }

  return (
    <aside
      style={estiloTema('acai')}
      className="relative flex min-h-0 flex-col overflow-hidden border-r border-white/[.06] bg-gradient-to-b from-[#1F0A36] via-[#150726] to-[#0B0414] text-white"
    >
      <div aria-hidden className="pointer-events-none absolute -left-24 bottom-24 h-80 w-80 rounded-full bg-[#8B3DFF]/25 blur-[100px]" />

      <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto p-5 pb-4 [scrollbar-width:thin]">
        <div className="flex items-center justify-between gap-2">
          <p className="font-fraunces text-[28px] font-extrabold leading-none">
            {t.linha1} <span className={`italic ${lilas}`}>{t.linha2}</span>
          </p>
          <div className="flex items-center gap-2 text-xs">
            <span className={`flex items-center gap-1.5 ${statusBalanca.cor}`}>
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {statusBalanca.txt}
            </span>
            {(providerType === 'manual' || !conectada) && (
              <button onClick={() => reconnectSerial().catch(() => {})} className={pilula}>
                {t.conectar}
              </button>
            )}
            {providerType !== 'manual' && conectada && (
              <button onClick={() => setManualOverride(!manualOverride)} className={pilula}>
                {manualOverride ? t.voltarBalanca : t.digitarValor}
              </button>
            )}
          </div>
        </div>

        {mesaAlvo && (
          <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#D6B4FF] px-4 py-2 text-sm font-semibold text-[#150726]">
            <span>{t.para(rotuloMesa(mesaAlvo))}</span>
            <button onClick={limparMesa} aria-label={t.voltarBalcao}>
              <XIcon weight="bold" className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* peso */}
        <div className="mt-5">
          {digitando ? (
            <ValorDigitado
              aoConfirmar={(reais) => {
                if (!precoGrama) return
                const provider = useScaleStore.getState().provider as { setWeight?: (g: number) => void } | null
                provider?.setWeight?.(Math.round(reais / precoGrama))
                useSaleStore.getState().captureAmount(reais, precoGrama)
              }}
            />
          ) : (
            <>
              <p className={`font-fraunces text-[clamp(64px,6.5vw,96px)] font-extrabold leading-[.8] tabular-nums ${acai ? '' : 'text-white/20'}`}>
                {acai ? acai.gramas : '—'}
                <span className="text-3xl text-white/40"> g</span>
              </p>
              <div className="mt-3 flex items-end justify-between gap-3">
                <p className="text-sm tabular-nums text-white/45">{precoGrama ? t.oQuilo(brl(precoGrama * 1000)) : ''}</p>
                <p className={`font-fraunces text-4xl font-extrabold tabular-nums ${lilas}`}>{acai ? brl(acai.valor) : ''}</p>
              </div>
            </>
          )}
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <button
              onClick={() => useSaleStore.getState().toggleCasquinha()}
              aria-pressed={casquinha}
              className={`flex items-center gap-1.5 ${pilula} ${casquinha ? 'border-[#D6B4FF]/70 bg-[#D6B4FF]/15 text-white' : ''}`}
            >
              <IceCreamIcon weight="light" className="h-4 w-4" /> {t.casquinha(brl(precoCasquinha))}
            </button>
            {manual && valorCapturado !== null ? (
              <button onClick={() => useSaleStore.getState().reset()} className={`flex items-center gap-1.5 ${pilula}`}>
                <ArrowsClockwiseIcon weight="light" className="h-4 w-4" /> {t.alterarValor}
              </button>
            ) : (
              !manual && (
                <button onClick={pesarDeNovo} className={`flex items-center gap-1.5 ${pilula}`}>
                  <ArrowsClockwiseIcon weight="light" className="h-4 w-4" /> {t.pesarDeNovo}
                </button>
              )
            )}
          </div>
        </div>

        {/* avulsos */}
        {produtos.length > 0 && (
          <div className="mt-5">
            <p className="text-xs text-white/45">{t.junto}</p>
            <div className="mt-2 flex flex-wrap gap-1.5 text-[13px]">
              {produtos.map((p) => (
                <button key={p.id} onClick={() => adicionar(p)} className="rounded-full bg-white/[.06] px-3 py-1.5 transition-colors hover:bg-white/[.12]">
                  {p.name} <b className="tabular-nums text-white/60">{valor(Number(p.unit_price ?? 0))}</b>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* venda atual */}
        <ul className="mt-4 flex-1 space-y-1 text-sm">
          {acai && (
            <li className="flex justify-between">
              <span>
                {t.acaiLinha(acai.gramas)}
                {acai.casquinha && <span className="text-white/45"> {t.comCasquinha}</span>}
              </span>
              <span className="tabular-nums">{valor(acai.valor)}</span>
            </li>
          )}
          {avulsos.map((a) => (
            <li key={a.id} className="group flex items-center justify-between gap-2">
              <span>
                {a.qtd} {a.nome}
              </span>
              <span className="flex items-center gap-2 tabular-nums">
                {valor(a.preco * a.qtd)}
                <button
                  onClick={() => setAvulsos((ls) => ls.flatMap((l) => (l.id !== a.id ? [l] : l.qtd > 1 ? [{ ...l, qtd: l.qtd - 1 }] : [])))}
                  aria-label={t.tirar(a.nome)}
                  className="text-white/35 hover:text-[#FF8A7A]"
                >
                  <XIcon className="h-3.5 w-3.5" />
                </button>
              </span>
            </li>
          ))}
        </ul>

        {/* ação */}
        {mesaAlvo ? (
          <button
            onClick={lancarNaMesa}
            disabled={enviando || total <= 0}
            className="mt-3 flex items-center justify-between rounded-full bg-[#D6B4FF] py-2 pl-6 pr-2 text-lg font-bold text-[#150726] transition-transform active:scale-[.98] disabled:opacity-40"
          >
            <span>{t.lancarNa(rotuloMesa(mesaAlvo), brl(total))}</span>
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[#150726] text-[#D6B4FF]">
              <CheckIcon weight="bold" />
            </span>
          </button>
        ) : (
          <>
            <button
              onClick={cobrar}
              disabled={total <= 0}
              className="mt-3 flex items-center justify-between rounded-full bg-[#D6B4FF] py-2 pl-6 pr-2 text-lg font-bold text-[#150726] transition-transform active:scale-[.98] disabled:opacity-40"
            >
              <span>
                {t.cobrar} <span className="tabular-nums">{total > 0 ? brl(total) : ''}</span>
              </span>
              <span className="grid h-10 w-10 place-items-center rounded-full bg-[#150726] text-[#D6B4FF]">
                <CheckIcon weight="bold" />
              </span>
            </button>
            <p className="mt-1.5 text-center text-[11px] text-white/35">{t.dicaMesa}</p>
          </>
        )}

        {/* últimas vendas */}
        <div className="mt-3 border-t border-white/[.07] pt-2.5 text-xs">
          <div className="flex justify-between text-white/45">
            <span>{t.ultimas}</span>
            <button onClick={() => setTodas(true)} className="hover:text-white">
              {t.verTodas(turno?.sale_count ?? vendas.length)}
            </button>
          </div>
          <ul className="mt-1.5 space-y-1 tabular-nums text-white/70">
            {vendas.slice(0, 3).map((v) => (
              <li key={v.id} className="flex justify-between gap-2">
                <span className="truncate">
                  {hora(v.created_at)} · {descreverVenda(v)} · {v.payment_split ? t.dividido : nomeForma(v.payment_method)}
                </span>
                <span>{valor(Number(v.amount))}</span>
              </li>
            ))}
            {!vendas.length && <li className="text-white/35">{t.nenhumaVenda}</li>}
          </ul>
        </div>
      </div>

      {/* folha de pagamento */}
      <div
        aria-hidden={!folha}
        className={`absolute inset-x-0 bottom-0 z-10 max-h-full overflow-y-auto rounded-t-[2rem] border-t border-white/10 bg-[#1a0a2c] p-5 shadow-[0_-30px_60px_rgba(0,0,0,.5)] transition-all duration-300 ease-[cubic-bezier(.32,.72,0,1)] ${
          folha ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0'
        }`}
      >
        <div className="flex items-center justify-between">
          <p className="font-fraunces text-2xl font-extrabold">{t.comoPaga}</p>
          <button onClick={() => setFolha(false)} aria-label={t.fechar} className="text-white/50 hover:text-white">
            <XIcon weight="light" className="h-5 w-5" />
          </button>
        </div>
        <p className={`mt-1 font-fraunces text-4xl font-extrabold tabular-nums ${lilas}`}>{brl(total)}</p>

        <div className="mt-4 grid grid-cols-2 gap-2" role="group" aria-label={t.comoPaga}>
          {FORMAS.map(({ forma: f, nome, Icone }, i) => (
            <button
              key={f}
              onClick={() => {
                setForma(f)
                if (dividir?.forma === f) setDividir(null)
              }}
              aria-pressed={forma === f}
              className={`rounded-2xl border py-3.5 transition-colors ${
                forma === f ? 'border-[#D6B4FF]/60 bg-[#D6B4FF]/15 font-semibold' : 'border-white/10 text-white/75 hover:border-white/25'
              }`}
            >
              <Icone weight="light" className="mx-auto mb-1 h-6 w-6" />
              {nome} <span className="text-[10px] text-white/30">{i + 1}</span>
            </button>
          ))}
        </div>

        {dividir ? (
          <div className="mt-3 rounded-2xl bg-white/[.05] p-3 text-sm">
            <div className="flex items-center justify-between">
              <p className="text-white/55">{t.segundaForma}</p>
              <button onClick={() => setDividir(null)} className="text-xs text-white/45 hover:text-white">
                {t.naoDividir}
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {FORMAS.filter((x) => x.forma !== forma).map((x) => (
                <button
                  key={x.forma}
                  onClick={() => setDividir({ ...dividir, forma: x.forma })}
                  className={`rounded-full px-3 py-1 ${dividir.forma === x.forma ? 'bg-[#D6B4FF] text-[#150726] font-semibold' : 'bg-white/10'}`}
                >
                  {x.nome}
                </button>
              ))}
            </div>
            <label className="mt-2 flex items-center gap-2">
              <span className="text-white/55">{t.valorNela}</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min={0}
                value={dividir.valor || ''}
                onChange={(e) => setDividir({ ...dividir, valor: Number(e.target.value) || 0 })}
                className="w-28 rounded-lg border border-white/10 bg-black/20 px-2 py-1 tabular-nums outline-none focus:border-[#D6B4FF]/60"
              />
              <span className="text-white/45">{t.restoNa(nomeForma(forma), brl(Math.max(0, total - dividir.valor)))}</span>
            </label>
          </div>
        ) : (
          <button
            onClick={() => setDividir({ forma: FORMAS.find((x) => x.forma !== forma)!.forma, valor: 0 })}
            className="mt-2 text-xs text-white/50 hover:text-white"
          >
            {t.dividir}
          </button>
        )}

        {dinheiro !== null && (
          <div className="mt-3 rounded-2xl bg-white/[.05] p-3 text-sm">
            <p className="text-white/55">{dividir ? t.recebeuParte(brl(dinheiro)) : t.recebeu}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 tabular-nums">
              {getQuickValues(dinheiro).map((v) => (
                <button
                  key={v}
                  onClick={() => setRecebido(v)}
                  className={`rounded-full px-3 py-1 ${recebido === v ? 'bg-[#D6B4FF] font-semibold text-[#150726]' : 'bg-white/10'}`}
                >
                  {valor(v)}
                </button>
              ))}
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                placeholder={t.outro}
                value={recebido ?? ''}
                onChange={(e) => setRecebido(e.target.value === '' ? null : Number(e.target.value))}
                className="w-24 rounded-lg border border-white/10 bg-black/20 px-2 py-1 outline-none focus:border-[#D6B4FF]/60"
              />
            </div>
            {recebido !== null && (
              <p className="mt-2">
                {recebido >= dinheiro ? (
                  <>
                    {t.troco} <b className="tabular-nums text-emerald-300">{brl(recebido - dinheiro)}</b>
                  </>
                ) : (
                  <span className="text-[#FF8A7A]">{t.falta(brl(dinheiro - recebido))}</span>
                )}
              </p>
            )}
          </div>
        )}

        <button
          onClick={confirmar}
          disabled={enviando || !pagamentoOk(total, pagamento)}
          className="mt-4 w-full rounded-full bg-[#D6B4FF] py-3.5 text-lg font-bold text-[#150726] transition-transform active:scale-[.98] disabled:opacity-40"
        >
          {enviando ? t.confirmando : t.confirmar}
        </button>
      </div>

      <Dialog open={todas} onOpenChange={setTodas}>
        <DialogContent className="max-w-3xl border-pdv-borda bg-pdv-fundo text-white">
          <DialogHeader>
            <DialogTitle className="font-fraunces text-2xl">{t.vendasDoTurno}</DialogTitle>
          </DialogHeader>
          <div className="max-h-[70vh] overflow-y-auto">
            <ShiftSalesContent />
          </div>
        </DialogContent>
      </Dialog>
    </aside>
  )
}
