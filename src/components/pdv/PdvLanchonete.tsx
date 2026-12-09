// Caixa da loja com garçom (Pepi Burguer + Rei do Açaí): tudo numa tela, sem aba.
// Esquerda, na cor do açaí: a balança de sempre. Direita, na cor da Pepi: as
// mesas, os pedidos que o garçom lança (imprimem sozinhos pelo
// ImpressoraDaCozinha) e o delivery. Lanche não se lança aqui: quem lança é o garçom.
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BellRingingIcon, CookingPotIcon, PrinterIcon } from '@phosphor-icons/react'
import { useLocationData } from '@/hooks/useLocationData'
import { useMesaPedidos } from '@/hooks/useMesaPedidos'
import { useTableCount } from '@/hooks/useTableCount'
import { useDeliveryEnabled } from '@/hooks/useFinanceEnabled'
import { useDelivery } from '@/hooks/useDelivery'
import { useCombinedOrderStore } from '@/stores/combinedOrderStore'
import { useSaleStore } from '@/stores/saleStore'
import { useScaleStore } from '@/stores/scaleStore'
import { brl } from '@/lib/cardapio'
import { imprimirComanda } from '@/lib/comanda'
import { PROXIMO, type PedidoDelivery } from '@/lib/delivery'
import {
  contasPorMesa,
  minutosDesde,
  nomesDasMesas,
  pedidoNovo,
  rotuloMesa,
  situacaoMesa,
  type PedidoMesa,
  type Situacao,
} from '@/lib/mesas'
import { estiloTema } from '@/lib/temas'
import { botaoAvancar } from '@/content/delivery'
import { caixa, faseDelivery, limitesMesa } from '@/content/caixa'
import { ShiftStatusBar } from '@/components/shifts/ShiftStatusBar'
import { ScaleConnectionStatus } from './ScaleConnectionStatus'
import { WeightDisplay } from './WeightDisplay'
import { PriceDisplay } from './PriceDisplay'
import { PaymentMethodSelector } from './PaymentMethodSelector'
import { CashFlow } from './CashFlow'
import { ConfirmSaleButton } from './ConfirmSaleButton'

/** Relógio de 30 s: o "há X min" e a cor das mesas andam sozinhos. */
function useAgora() {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])
  return agora
}

const rotulo = 'text-[11px] uppercase tracking-[.2em]'

function Acai() {
  const isManualMode = useScaleStore((s) => s.providerType === 'manual')
  const paymentMethod = useSaleStore((s) => s.paymentMethod)
  // Aqui não há pedido conjunto: o açaí é sempre venda direta.
  useEffect(() => {
    useCombinedOrderStore.getState().activateOrder(null)
  }, [])

  return (
    <aside
      style={estiloTema('acai')}
      className="relative flex min-h-0 flex-col overflow-y-auto overflow-x-hidden border-r border-white/[.06] bg-gradient-to-b from-pdv-painel via-pdv-fundo to-[#07030f] p-6 text-white [scrollbar-width:thin]"
    >
      <div aria-hidden className="pointer-events-none absolute -left-24 bottom-10 h-80 w-80 rounded-full bg-pdv-acento2/40 blur-[100px]" />
      <div aria-hidden className="pointer-events-none absolute right-0 top-16 h-48 w-48 rounded-full bg-[#FF5FA2]/10 blur-[80px]" />
      <p className="relative font-fraunces text-4xl font-extrabold leading-none">
        {caixa.acaiLinha1}
        <br />
        <span className="italic text-[#D6B4FF]">{caixa.acaiLinha2}</span>
      </p>
      <div className="relative mt-4">
        <ScaleConnectionStatus />
      </div>
      <div className="relative mt-auto flex flex-col gap-3 pt-6">
        <WeightDisplay grande />
        {!isManualMode && <PriceDisplay />}
        {/* Coluna estreita: as 4 formas em 2×2 (o seletor sozinho usa 4 lado a lado). */}
        <div className="[&_[role=group]]:grid-cols-2">
          <PaymentMethodSelector />
        </div>
        {paymentMethod === 'cash' && <CashFlow />}
        <ConfirmSaleButton />
      </div>
    </aside>
  )
}

const corMesa: Record<Situacao, { cartao: string; texto: string }> = {
  novo: { cartao: 'border-pdv-destaque/60 bg-pdv-destaque/[.10] pulsa', texto: 'text-pdv-destaque font-semibold' },
  ok: { cartao: 'border-white/10 bg-white/[.04]', texto: 'text-white/50' },
  atencao: { cartao: 'border-orange-400/40 bg-orange-400/[.07]', texto: 'text-orange-300 font-semibold' },
  atrasado: { cartao: 'border-[#FF8A7A]/50 bg-[#FF8A7A]/[.09]', texto: 'text-[#FF8A7A] font-semibold' },
}

function Mesas({ pedidos, agora }: { pedidos: PedidoMesa[]; agora: number }) {
  const qtd = useTableCount() ?? 0
  const contas = useMemo(() => [...contasPorMesa(pedidos).values()], [pedidos])
  const ocupadas = new Set(contas.map((c) => c.mesa))
  const livres = nomesDasMesas(qtd).filter((m) => m !== 'Balcão' && !ocupadas.has(m))

  return (
    <section>
      <div className="flex items-baseline gap-3">
        <h2 className="font-fraunces text-2xl font-extrabold">{caixa.salao}</h2>
        <span className="text-sm text-white/40">{caixa.mesasOcupadas(contas.length, qtd)}</span>
      </div>
      <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-2.5">
        {contas.map((c) => {
          const s = situacaoMesa(c, agora, limitesMesa)
          return (
            <Link
              key={c.mesa}
              to="/mesas"
              className={`rounded-2xl border p-3.5 transition-colors hover:border-white/30 ${corMesa[s.tipo].cartao}`}
            >
              <p className="font-fraunces text-2xl font-extrabold leading-none">{rotuloMesa(c.mesa)}</p>
              <p className="mt-2 text-lg font-semibold tabular-nums">{brl(c.total)}</p>
              <p className={`text-xs ${corMesa[s.tipo].texto}`}>{s.tipo === 'novo' ? caixa.pedidoNovo : caixa.ha(s.min)}</p>
            </Link>
          )
        })}
        {livres.length > 0 && (
          <div className="flex flex-col justify-center rounded-2xl border border-dashed border-white/10 p-3.5 text-white/40">
            <p className="text-xs">{caixa.livres(livres.length)}</p>
            <p className="mt-1 text-sm tabular-nums text-white/55">{livres.join(' · ')}</p>
          </div>
        )}
        {!contas.length && !livres.length && <p className="text-sm text-white/40">{caixa.semMesa}</p>}
      </div>
    </section>
  )
}

function CartaoPedido({ p, novo, agora, loja }: { p: PedidoMesa; novo: boolean; agora: number; loja: string }) {
  const min = minutosDesde(p.created_at, agora)
  return (
    <article
      className={`rounded-[1.4rem] border p-4 ${
        novo ? 'border-pdv-destaque/40 bg-gradient-to-b from-pdv-destaque/[.12] to-transparent' : 'border-white/10 bg-white/[.04]'
      }`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-fraunces text-2xl font-extrabold">{rotuloMesa(p.mesa)}</span>
        <span className={`text-xs ${min >= limitesMesa.atrasado ? 'font-semibold text-[#FF8A7A]' : 'text-white/45'}`}>
          {caixa.ha(min)}
        </span>
      </div>
      <p className="text-xs text-white/45">
        #{p.numero}
        {p.garcom && ` · ${p.garcom}`}
      </p>
      <ul className="mt-2.5 space-y-1 text-sm">
        {p.itens.map((i, k) => (
          <li key={k}>
            <b className={novo ? 'text-pdv-destaque' : 'text-white'}>{i.qtd}</b> {i.nome} {i.tamanho}
            {i.obs && <span className="text-white/45"> · {i.obs}</span>}
          </li>
        ))}
      </ul>
      {novo ? (
        p.impresso ? (
          <p className="mt-3 flex items-center gap-1.5 text-xs text-emerald-300">
            <PrinterIcon weight="light" className="h-4 w-4" /> {caixa.impresso}
          </p>
        ) : (
          <button
            onClick={() => imprimirComanda(p, loja)}
            className="mt-3 flex items-center gap-1.5 text-xs text-pdv-destaque hover:underline"
          >
            <PrinterIcon weight="light" className="h-4 w-4" /> {caixa.imprimindo}
          </button>
        )
      ) : (
        <p className="mt-2 text-xs tabular-nums text-white/40">{brl(Number(p.total))}</p>
      )}
    </article>
  )
}

function Coluna({ titulo, vazio, destaque, children }: { titulo: string; vazio: string; destaque?: boolean; children: React.ReactNode[] }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <p className={`flex items-center gap-2 ${rotulo} ${destaque ? 'text-pdv-destaque' : 'text-white/45'}`}>
        {destaque ? <span className="pulsa h-1.5 w-1.5 rounded-full bg-pdv-destaque" /> : <CookingPotIcon weight="light" className="h-3.5 w-3.5" />}
        {titulo}
      </p>
      {children.length ? children : <p className="rounded-[1.4rem] border border-dashed border-white/10 p-4 text-sm text-white/35">{vazio}</p>}
    </div>
  )
}

const ordemFase = Object.keys(faseDelivery)

function Delivery({ pedidos, ocupado, avancar, agora }: { pedidos: PedidoDelivery[]; ocupado: boolean; avancar: (p: PedidoDelivery) => void; agora: number }) {
  const abertos = pedidos
    .filter((p) => p.status in faseDelivery)
    .sort((a, b) => ordemFase.indexOf(a.status) - ordemFase.indexOf(b.status) || a.numero - b.numero)

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <p className={`flex items-center ${rotulo} text-white/45`}>
        {caixa.delivery}
        <span className="ml-auto text-emerald-300/80">● {caixa.whatsapp}</span>
      </p>
      {!abertos.length && (
        <p className="rounded-[1.4rem] border border-dashed border-white/10 p-4 text-sm text-white/35">{caixa.semDelivery}</p>
      )}
      {abertos.map((p) => {
        const novo = p.status === 'novo'
        return (
          <article
            key={p.id}
            className={`rounded-[1.4rem] border p-4 ${
              novo ? 'border-pdv-destaque/40 bg-pdv-destaque/[.06]' : p.status === 'saiu' ? 'border-white/10 opacity-60' : 'border-white/10 bg-white/[.03]'
            }`}
          >
            <div className="flex justify-between gap-2 text-sm">
              <b className="truncate">
                #{p.numero} {p.cliente_nome}
              </b>
              <span className="shrink-0 text-white/40">{caixa.ha(minutosDesde(p.created_at, agora))}</span>
            </div>
            <p className="mt-1 font-fraunces text-2xl font-extrabold tabular-nums">{brl(Number(p.total))}</p>
            <p className="text-xs text-white/50">
              {p.pagamento} · {faseDelivery[p.status]}
            </p>
            {PROXIMO[p.status] && (
              <button
                onClick={() => avancar(p)}
                disabled={ocupado}
                className={`mt-3 w-full rounded-full py-2.5 text-sm font-bold transition-colors disabled:opacity-50 ${
                  novo ? 'bg-pdv-destaque text-black hover:brightness-110' : 'border border-white/15 text-white/75 hover:border-white/40 hover:text-white'
                }`}
              >
                {botaoAvancar[p.status]}
              </button>
            )}
          </article>
        )
      })}
    </div>
  )
}

export function PdvLanchonete() {
  const { data: loja } = useLocationData()
  const { data: pedidos = [] } = useMesaPedidos()
  const comDelivery = useDeliveryEnabled() === true
  const delivery = useDelivery()
  const agora = useAgora()
  const nome = loja?.brand_name ?? loja?.name ?? ''
  const [primeira, ...resto] = nome.split(' ')

  const vivos = pedidos.filter((p) => !p.cancelado).sort((a, b) => b.created_at.localeCompare(a.created_at))
  const chegou = vivos.filter((p) => pedidoNovo(p, agora))
  const naCozinha = vivos.filter((p) => !pedidoNovo(p, agora))
  const novos = chegou.length + (comDelivery ? delivery.pedidos.filter((p) => p.status === 'novo').length : 0)

  return (
    <div className="grid h-full min-h-0 flex-1 grid-cols-1 font-sora text-white lg:grid-cols-[minmax(340px,1fr)_2fr]">
      <Acai />

      <main className="relative flex min-h-0 flex-col gap-5 overflow-y-auto overflow-x-hidden bg-pdv-fundo p-6 [scrollbar-width:thin]">
        <div aria-hidden className="pointer-events-none absolute -right-32 -top-32 h-[420px] w-[420px] rounded-full bg-pdv-acento/35 blur-[120px]" />
        <div aria-hidden className="pointer-events-none absolute bottom-0 right-40 h-72 w-72 rounded-full bg-pdv-destaque/[.07] blur-[100px]" />

        <header className="relative flex flex-wrap items-center gap-x-4 gap-y-3">
          {loja?.logo_url && <img src={loja.logo_url} alt="" className="h-14 w-14 rounded-full bg-white object-contain p-1" />}
          <p className="font-fraunces text-3xl font-extrabold leading-none">
            {primeira} <span className="italic text-pdv-destaque">{resto.join(' ')}</span>
          </p>
          {novos > 0 && (
            <span className="flex items-center gap-1.5 rounded-full border border-pdv-destaque/40 bg-pdv-destaque/10 px-4 py-2 text-sm font-semibold text-pdv-destaque">
              <BellRingingIcon weight="light" className="h-4 w-4" /> {caixa.novos(novos)}
            </span>
          )}
          <div className="ml-auto min-w-0 [&>div]:gap-4">
            <ShiftStatusBar />
          </div>
        </header>

        <div className="relative">
          <Mesas pedidos={pedidos} agora={agora} />
        </div>

        <div className={`relative grid gap-4 md:grid-cols-2 ${comDelivery ? 'xl:grid-cols-3' : ''}`}>
          <Coluna titulo={caixa.chegou} vazio={caixa.nadaChegou} destaque>
            {chegou.map((p) => (
              <CartaoPedido key={p.id} p={p} novo agora={agora} loja={nome} />
            ))}
          </Coluna>
          <Coluna titulo={caixa.naCozinha} vazio={caixa.nadaNaCozinha}>
            {naCozinha.map((p) => (
              <CartaoPedido key={p.id} p={p} novo={false} agora={agora} loja={nome} />
            ))}
          </Coluna>
          {comDelivery && (
            <div className="md:col-span-2 xl:col-span-1">
              <Delivery pedidos={delivery.pedidos} ocupado={delivery.ocupado} avancar={delivery.avancar} agora={agora} />
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
