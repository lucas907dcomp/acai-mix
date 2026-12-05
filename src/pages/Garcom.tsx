// Garçom no celular (/garcom): escolhe a mesa, lança o pedido (cai no caixa,
// que imprime a comanda para a cozinha) e fecha a conta (vira venda no turno).
import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check, ChefHat, Clock, Plus, Printer, Receipt, Search, Send, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { useGarcomEnabled } from '@/hooks/useFinanceEnabled'
import { useMesaPedidos } from '@/hooks/useMesaPedidos'
import {
  COLUNAS_CARDAPIO,
  CSS_CARDAPIO,
  brl,
  tokensDaCor,
  centavos,
  juntarLinha,
  paraBanco,
  type ItemCardapio,
  type Linha,
} from '@/lib/cardapio'
import { contasPorMesa, minutosDesde, nomesDasMesas, rotuloMesa, type ContaMesa } from '@/lib/mesas'
import { descreverItemDelivery } from '@/lib/delivery'
import { Foto, ItemSheet, Sheet, Stepper } from '@/components/cardapio/Partes'

const PAGAMENTOS = [
  { id: 'pix', nome: 'Pix' },
  { id: 'credit', nome: 'Crédito' },
  { id: 'debit', nome: 'Débito' },
  { id: 'cash', nome: 'Dinheiro' },
] as const

type Loja = { nome: string; logo: string | null; cor: string; mesas: number }

function useLoja() {
  const locationId = useAuthStore((s) => s.profile?.location_id)
  return useQuery<Loja>({
    queryKey: ['garcom-loja', locationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('locations')
        .select('name, brand_name, logo_url, delivery_cor, table_count')
        .eq('id', locationId!)
        .single()
      if (error) throw error
      return {
        nome: data.brand_name ?? data.name,
        logo: data.logo_url,
        cor: data.delivery_cor ?? '#5B1A6B',
        mesas: data.table_count || 10,
      }
    },
    enabled: !!locationId,
    staleTime: 10 * 60_000,
  })
}

function useCardapio() {
  const locationId = useAuthStore((s) => s.profile?.location_id)
  return useQuery<ItemCardapio[]>({
    queryKey: ['garcom-cardapio', locationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('delivery_menu')
        .select(COLUNAS_CARDAPIO)
        .eq('location_id', locationId!)
        .eq('ativo', true)
        .order('ordem')
      if (error) throw error
      return data as unknown as ItemCardapio[]
    },
    enabled: !!locationId,
    staleTime: 5 * 60_000,
  })
}

export default function Garcom() {
  const ligado = useGarcomEnabled()
  const { data: loja } = useLoja()
  const { data: pedidos = [] } = useMesaPedidos()
  const [mesa, setMesa] = useState<string | null>(null)
  const [agora, setAgora] = useState(() => Date.now())
  const [garcom, setGarcom] = useState(() => localStorage.getItem('garcom-nome') ?? '')

  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    document.title = 'Garçom'
  }, [])

  const contas = useMemo(() => contasPorMesa(pedidos), [pedidos])

  if (ligado === false) return <Navigate to="/pos" replace />
  if (!loja) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#FAF7FB]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#E7DCEB] border-t-[#5B1A6B]" />
      </div>
    )
  }

  const mesas = nomesDasMesas(loja.mesas)
  // Mesa que tem pedido mas não está na lista (loja diminuiu as mesas) continua aparecendo.
  for (const m of contas.keys()) if (!mesas.includes(m)) mesas.push(m)

  return (
    <div style={tokensDaCor(loja.cor)} className="min-h-screen bg-[#FAF7FB] text-[#2B1630] antialiased">
      <style>{CSS_CARDAPIO}</style>
      {mesa ? (
        <MesaAberta
          mesa={mesa}
          conta={contas.get(mesa)}
          garcom={garcom}
          agora={agora}
          onVoltar={() => setMesa(null)}
        />
      ) : (
        <>
          <header className="sticky top-0 z-10 flex items-center gap-3 bg-[var(--cor)] px-4 py-3 text-white shadow">
            {loja.logo && <img src={loja.logo} alt="" className="h-10 w-10 rounded-full bg-white object-contain p-0.5" />}
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-black leading-tight">{loja.nome}</p>
              <p className="text-xs font-semibold opacity-80">Garçom · escolha a mesa</p>
            </div>
          </header>
          <div className="px-4 pt-4">
            <input
              value={garcom}
              onChange={(e) => {
                setGarcom(e.target.value.slice(0, 40))
                localStorage.setItem('garcom-nome', e.target.value.slice(0, 40))
              }}
              placeholder="Seu nome (sai na comanda)"
              className="w-full rounded-2xl border-2 border-[#EFE6F1] bg-white px-4 py-2.5 text-[15px] focus:border-[var(--cor)] focus:outline-none"
            />
          </div>
          <main className="grid grid-cols-3 gap-3 p-4">
            {mesas.map((m) => {
              const c = contas.get(m)
              const ocupada = !!c
              return (
                <button
                  key={m}
                  onClick={() => setMesa(m)}
                  className={`flex aspect-square flex-col items-center justify-center rounded-3xl p-2 text-center shadow-sm transition-transform active:scale-95 ${
                    ocupada ? 'bg-[var(--cor)] text-white' : 'bg-white text-[#2B1630]'
                  }`}
                >
                  <span className={`font-black leading-none ${/^\d+$/.test(m) ? 'text-4xl' : 'text-lg'}`}>{m}</span>
                  {ocupada ? (
                    <>
                      <span className="mt-1.5 text-[13px] font-extrabold">{brl(c.total)}</span>
                      <span className="flex items-center gap-1 text-[11px] opacity-80">
                        <Clock className="h-3 w-3" /> {minutosDesde(c.desde, agora)} min
                      </span>
                    </>
                  ) : (
                    <span className="mt-1.5 text-[11px] font-semibold text-[#9A8AA1]">livre</span>
                  )}
                </button>
              )
            })}
          </main>
        </>
      )}
    </div>
  )
}

function MesaAberta({
  mesa,
  conta,
  garcom,
  agora,
  onVoltar,
}: {
  mesa: string
  conta: ContaMesa | undefined
  garcom: string
  agora: number
  onVoltar: () => void
}) {
  const [lancando, setLancando] = useState(!conta)
  const [fechando, setFechando] = useState(false)

  if (lancando)
    return <NovoPedido mesa={mesa} garcom={garcom} onFechar={() => (conta ? setLancando(false) : onVoltar())} />

  return (
    <>
      <header className="sticky top-0 z-10 flex items-center gap-3 bg-[var(--cor)] px-3 py-3 text-white shadow">
        <button onClick={onVoltar} aria-label="Voltar às mesas" className="grid h-10 w-10 place-items-center rounded-full bg-white/15">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex-1">
          <p className="text-lg font-black leading-tight">{rotuloMesa(mesa)}</p>
          {conta && <p className="text-xs font-semibold opacity-80">aberta há {minutosDesde(conta.desde, agora)} min</p>}
        </div>
        {conta && <p className="text-xl font-black">{brl(conta.total)}</p>}
      </header>

      <main className="space-y-3 p-4 pb-40">
        {conta?.pedidos.map((p) => (
          <section key={p.id} className={`rounded-3xl bg-white p-4 shadow-sm ${p.cancelado ? 'opacity-50' : ''}`}>
            <div className="mb-2 flex items-center justify-between text-[13px] font-bold text-[#9A8AA1]">
              <span>
                Pedido #{p.numero} · {new Date(p.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </span>
              {p.cancelado ? (
                <span className="text-red-600">cancelado</span>
              ) : p.impresso ? (
                <span className="flex items-center gap-1 text-[#1FAF5A]">
                  <ChefHat className="h-4 w-4" /> na cozinha
                </span>
              ) : (
                <span className="flex items-center gap-1 text-amber-600">
                  <Printer className="h-4 w-4" /> imprimindo…
                </span>
              )}
            </div>
            <ul className="space-y-1.5">
              {p.itens.map((i, k) => (
                <li key={k} className="flex justify-between gap-3 text-[15px]">
                  <span>
                    <b>{i.qtd}x</b> {descreverItemDelivery(i)}
                  </span>
                  <span className="shrink-0 font-bold">{brl(i.qtd * i.preco)}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>

      <div className="fixed inset-x-0 bottom-0 grid grid-cols-2 gap-3 border-t border-[#EFE6F1] bg-white p-4">
        <button
          onClick={() => setLancando(true)}
          className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--cor-clara)] py-4 font-extrabold text-[var(--cor)]"
        >
          <Plus className="h-5 w-5" /> Pedido
        </button>
        <button
          onClick={() => setFechando(true)}
          disabled={!conta || conta.total <= 0}
          className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--cor)] py-4 font-extrabold text-white disabled:opacity-40"
        >
          <Receipt className="h-5 w-5" /> Fechar conta
        </button>
      </div>

      {fechando && conta && (
        <FecharConta
          conta={conta}
          onFechar={() => setFechando(false)}
          onFechada={() => {
            setFechando(false)
            onVoltar()
          }}
        />
      )}
    </>
  )
}

function NovoPedido({ mesa, garcom, onFechar }: { mesa: string; garcom: string; onFechar: () => void }) {
  const { data: itens = [] } = useCardapio()
  const qc = useQueryClient()
  const [busca, setBusca] = useState('')
  const [aberto, setAberto] = useState<ItemCardapio | null>(null)
  const [linhas, setLinhas] = useState<Linha[]>([])
  const [enviando, setEnviando] = useState(false)
  const [revisar, setRevisar] = useState(false)

  const termo = busca.trim().toLowerCase()
  const filtrados = termo ? itens.filter((i) => `${i.nome} ${i.secao}`.toLowerCase().includes(termo)) : itens
  const secoes = [...new Set(filtrados.map((i) => i.secao))]
  const total = centavos(linhas.reduce((s, l) => s + l.preco * l.qtd, 0))
  const qtd = linhas.reduce((s, l) => s + l.qtd, 0)

  async function enviar() {
    setEnviando(true)
    const { error } = await supabase.rpc('fn_lancar_mesa', {
      p_mesa: mesa,
      p_itens: paraBanco(linhas),
      p_garcom: garcom.trim() || undefined,
    })
    setEnviando(false)
    if (error) {
      toast.error(error.message || 'Não consegui enviar. Confira a internet.')
      return
    }
    toast.success(`${rotuloMesa(mesa)}: pedido enviado para a cozinha`)
    qc.invalidateQueries({ queryKey: ['mesa-pedidos'] })
    onFechar()
  }

  return (
    <>
      <header className="sticky top-0 z-10 space-y-3 bg-[var(--cor)] px-3 pb-3 pt-3 text-white shadow">
        <div className="flex items-center gap-3">
          <button onClick={onFechar} aria-label="Voltar" className="grid h-10 w-10 place-items-center rounded-full bg-white/15">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <p className="flex-1 text-lg font-black">Novo pedido · {rotuloMesa(mesa)}</p>
        </div>
        <label className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2.5 text-[#2B1630]">
          <Search className="h-4 w-4 text-[#9A8AA1]" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar no cardápio"
            className="flex-1 bg-transparent text-[15px] focus:outline-none"
          />
          {busca && (
            <button onClick={() => setBusca('')} aria-label="Limpar busca">
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
      </header>

      <main className="space-y-6 p-4 pb-32">
        {secoes.map((s) => (
          <section key={s}>
            <h2 className="mb-2 text-lg font-black">{s}</h2>
            <div className="space-y-2">
              {filtrados
                .filter((i) => i.secao === s)
                .map((i) => (
                  <button
                    key={i.id}
                    onClick={() => setAberto(i)}
                    className="flex w-full items-center gap-3 rounded-2xl bg-white p-2 text-left shadow-sm active:scale-[0.99]"
                  >
                    <Foto item={i} className="h-14 w-14 shrink-0 rounded-xl" />
                    <span className="min-w-0 flex-1 font-bold leading-tight">{i.nome}</span>
                    <span className="pr-2 text-[15px] font-black text-[var(--cor)]">
                      {brl(Math.min(...i.tamanhos.map((t) => t.preco)))}
                    </span>
                  </button>
                ))}
            </div>
          </section>
        ))}
      </main>

      {qtd > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#EFE6F1] bg-white p-4">
          <button
            onClick={() => setRevisar(true)}
            className="flex w-full items-center justify-between rounded-2xl bg-[var(--cor)] px-5 py-4 font-extrabold text-white"
          >
            <span>Ver pedido ({qtd})</span>
            <span>{brl(total)}</span>
          </button>
        </div>
      )}

      {aberto && (
        <ItemSheet
          item={aberto}
          onFechar={() => setAberto(null)}
          onAdicionar={(l) => {
            setLinhas((a) => juntarLinha(a, l))
            setAberto(null)
          }}
        />
      )}

      {revisar && (
        <Sheet onFechar={() => setRevisar(false)} titulo="Conferir pedido">
          <div className="flex items-center justify-between px-5 pb-2 pt-5">
            <h2 className="text-2xl font-black">{rotuloMesa(mesa)}</h2>
            <button onClick={() => setRevisar(false)} aria-label="Fechar" className="grid h-10 w-10 place-items-center rounded-full bg-[var(--cor-clara)]">
              <X className="h-5 w-5" />
            </button>
          </div>
          <ul className="divide-y divide-[#F2EAF3] overflow-y-auto px-5">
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
                {l.qtd === 1 && (
                  <button
                    onClick={() => setLinhas((a) => a.filter((x) => x.chave !== l.chave))}
                    aria-label={`Tirar ${l.nome}`}
                    className="grid h-9 w-9 place-items-center text-[#9A8AA1]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
                <Stepper
                  qtd={l.qtd}
                  min={0}
                  onMenos={() =>
                    setLinhas((a) => a.map((x) => (x.chave === l.chave ? { ...x, qtd: x.qtd - 1 } : x)).filter((x) => x.qtd > 0))
                  }
                  onMais={() => setLinhas((a) => a.map((x) => (x.chave === l.chave ? { ...x, qtd: x.qtd + 1 } : x)))}
                />
              </li>
            ))}
          </ul>
          <div className="border-t border-[#F2EAF3] p-4">
            <button
              onClick={enviar}
              disabled={enviando || !linhas.length}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--cor)] py-4 text-[17px] font-extrabold text-white disabled:opacity-40"
            >
              <Send className="h-5 w-5" /> {enviando ? 'Enviando…' : `Enviar para a cozinha · ${brl(total)}`}
            </button>
          </div>
        </Sheet>
      )}
    </>
  )
}

function FecharConta({ conta, onFechar, onFechada }: { conta: ContaMesa; onFechar: () => void; onFechada: () => void }) {
  const qc = useQueryClient()
  const [pagamento, setPagamento] = useState<(typeof PAGAMENTOS)[number]['id'] | null>(null)
  const [recebido, setRecebido] = useState('')
  const [enviando, setEnviando] = useState(false)
  const valorRecebido = Number(recebido.replace(',', '.')) || 0
  const troco = pagamento === 'cash' && valorRecebido > conta.total ? centavos(valorRecebido - conta.total) : 0

  async function fechar() {
    if (!pagamento) return
    setEnviando(true)
    const { error } = await supabase.rpc('fn_fechar_mesa', { p_mesa: conta.mesa, p_pagamento: pagamento })
    setEnviando(false)
    if (error) {
      toast.error(error.message || 'Não consegui fechar a conta. Confira a internet.')
      return
    }
    toast.success(`${rotuloMesa(conta.mesa)} fechada: ${brl(conta.total)}`)
    qc.invalidateQueries({ queryKey: ['mesa-pedidos'] })
    onFechada()
  }

  return (
    <Sheet onFechar={onFechar} titulo="Fechar conta">
      <div className="space-y-5 overflow-y-auto p-5">
        <div className="text-center">
          <p className="text-sm font-bold text-[#9A8AA1]">{rotuloMesa(conta.mesa)} · total</p>
          <p className="text-4xl font-black text-[var(--cor)]">{brl(conta.total)}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {PAGAMENTOS.map((p) => (
            <button
              key={p.id}
              onClick={() => setPagamento(p.id)}
              aria-pressed={pagamento === p.id}
              className={`rounded-2xl py-4 text-[15px] font-extrabold transition-colors ${
                pagamento === p.id ? 'bg-[var(--cor)] text-white' : 'bg-[var(--cor-clara)] text-[#4A3352]'
              }`}
            >
              {p.nome}
            </button>
          ))}
        </div>
        {pagamento === 'cash' && (
          <label className="block">
            <span className="mb-1 block text-sm font-bold text-[#9A8AA1]">Recebido (para calcular o troco)</span>
            <input
              inputMode="decimal"
              value={recebido}
              onChange={(e) => setRecebido(e.target.value.slice(0, 10))}
              placeholder="Ex.: 100"
              className="w-full rounded-2xl border-2 border-[#EFE6F1] px-4 py-3 text-lg focus:border-[var(--cor)] focus:outline-none"
            />
            {troco > 0 && <p className="mt-2 text-center text-lg font-black">Troco: {brl(troco)}</p>}
          </label>
        )}
      </div>
      <div className="border-t border-[#F2EAF3] p-4">
        <button
          onClick={fechar}
          disabled={!pagamento || enviando}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1FAF5A] py-4 text-[17px] font-extrabold text-white disabled:opacity-40"
        >
          <Check className="h-5 w-5" /> {enviando ? 'Fechando…' : 'Confirmar pagamento'}
        </button>
      </div>
    </Sheet>
  )
}
