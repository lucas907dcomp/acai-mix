// PDV de lanchonete com açaí (loja com garçom): lanches e açaí na mesma tela,
// um pedido só do lado. O açaí é o fluxo de balança de sempre, numa aba com a
// cor do açaí; a balança fica ligada ao trocar de aba (é a mesma página).
// Ao cobrar, os itens do cardápio saem na impressora como comanda da cozinha.
import { useMemo, useState } from 'react'
import { ChefHat, Plus, Receipt, ShoppingBag, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { useCardapio } from '@/hooks/useCardapio'
import { useLocationData } from '@/hooks/useLocationData'
import { useCombinedOrderStore, type CombinedOrderItem } from '@/stores/combinedOrderStore'
import { useSaleStore } from '@/stores/saleStore'
import { useScaleStore } from '@/stores/scaleStore'
import { brl, CSS_CARDAPIO, precoUnit, temTamanhos, tokensDaCor, type ItemCardapio, type Linha } from '@/lib/cardapio'
import { descreverItem, imprimirConta } from '@/lib/imprimirConta'
import { estiloTema } from '@/lib/temas'
import { Foto, ItemSheet } from '@/components/cardapio/Partes'
import { ScaleConnectionStatus } from './ScaleConnectionStatus'
import { WeightDisplay } from './WeightDisplay'
import { PriceDisplay } from './PriceDisplay'
import { PaymentMethodSelector } from './PaymentMethodSelector'
import { CashFlow } from './CashFlow'
import { ConfirmSaleButton } from './ConfirmSaleButton'
import { CombinedOrderPaymentModal } from './CombinedOrderPaymentModal'
import { ShiftSalesContent } from './ShiftSalesTable'

const nomeDaLinha = (l: Omit<Linha, 'chave'>) =>
  [l.nome, l.tamanho, l.opcoes.length ? `+ ${l.opcoes.join(', ')}` : '', l.obs ? `(${l.obs})` : '']
    .filter(Boolean)
    .join(' ')

/** Item sem escolha nenhuma (bebida): entra direto, sem abrir a folha. */
const direto = (i: ItemCardapio) => !temTamanhos(i) && !i.grupos?.length && !i.acomp_opcoes?.length

/** Põe no pedido aberto; sem pedido aberto, abre o próximo "Balcão N". */
function adicionarAoPedido(l: Omit<Linha, 'chave'>) {
  const st = useCombinedOrderStore.getState()
  if (!st.orders.some((o) => o.id === st.activeOrderId)) {
    let n = 1
    while (st.orders.some((o) => o.name === `Balcão ${n}`)) n++
    st.createOrder(`Balcão ${n}`)
    const novo = useCombinedOrderStore.getState().orders.at(-1)!
    st.activateOrder(novo.id)
  }
  useCombinedOrderStore.getState().addUnitItem({
    type: 'unit',
    product_id: l.itemId,
    product_name: nomeDaLinha(l),
    quantity: l.qtd,
    unit_price: l.preco,
    amount: Math.round(l.preco * l.qtd * 100) / 100,
  })
}

function Cardapio({ itens, cor }: { itens: ItemCardapio[]; cor: string }) {
  const secoes = useMemo(() => [...new Set(itens.map((i) => i.secao))], [itens])
  const [secao, setSecao] = useState<string | null>(null)
  const [aberto, setAberto] = useState<ItemCardapio | null>(null)
  const atual = secao ?? secoes[0]

  function tocar(i: ItemCardapio) {
    if (!direto(i)) return setAberto(i)
    const t = i.tamanhos[0]
    adicionarAoPedido({ itemId: i.id, nome: i.nome, tamanho: '', opcoes: [], obs: '', preco: precoUnit(i, t, []), qtd: 1 })
    toast.success(`${i.nome} no pedido`, { duration: 1500 })
  }

  return (
    <div className="flex flex-col min-h-0 h-full" style={tokensDaCor(cor)}>
      <style>{CSS_CARDAPIO}</style>
      <div className="flex gap-2 px-4 py-3 border-b border-pdv-borda overflow-x-auto scrollbar-hide shrink-0">
        {secoes.map((s) => (
          <button
            key={s}
            onClick={() => setSecao(s)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
              s === atual ? 'bg-pdv-destaque text-pdv-fundo' : 'bg-pdv-borda/60 text-pdv-suave hover:text-white'
            }`}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto p-4 [scrollbar-color:rgb(var(--pdv-borda2))_transparent] [scrollbar-width:thin]">
        <div className="grid grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
          {itens
            .filter((i) => i.secao === atual)
            .map((i) => (
              <button
                key={i.id}
                onClick={() => tocar(i)}
                className="group text-left rounded-2xl overflow-hidden bg-pdv-borda/40 border border-pdv-borda hover:border-pdv-destaque active:scale-[0.98] transition-all"
              >
                <Foto item={i} className="h-32 w-full" />
                <div className="p-3">
                  <p className="font-bold text-white leading-tight line-clamp-2">{i.nome}</p>
                  <p className="mt-1 text-sm text-pdv-suave">
                    {temTamanhos(i) && 'a partir de '}
                    <span className="font-black text-pdv-destaque">
                      {brl(Math.min(...i.tamanhos.map((t) => Number(t.preco))))}
                    </span>
                  </p>
                </div>
              </button>
            ))}
        </div>
      </div>
      {aberto && (
        <ItemSheet
          item={aberto}
          onFechar={() => setAberto(null)}
          onAdicionar={(l) => {
            adicionarAoPedido(l)
            setAberto(null)
          }}
        />
      )}
    </div>
  )
}

function Acai() {
  const isManualMode = useScaleStore((s) => s.providerType === 'manual')
  const paymentMethod = useSaleStore((s) => s.paymentMethod)
  const activeOrderId = useCombinedOrderStore((s) => s.activeOrderId)
  return (
    // Cor do açaí só nesta aba: Rei do Açaí dentro da Pepi.
    <div className="h-full overflow-y-auto p-4 flex flex-col gap-3 bg-pdv-fundo" style={estiloTema('acai')}>
      <ScaleConnectionStatus />
      <WeightDisplay />
      {!isManualMode && <PriceDisplay />}
      <div className="flex-1" />
      {!activeOrderId && <PaymentMethodSelector />}
      {!activeOrderId && paymentMethod === 'cash' && <CashFlow />}
      <ConfirmSaleButton />
    </div>
  )
}

function Pedido({ loja, doCardapio }: { loja: string; doCardapio: Set<string> }) {
  const orders = useCombinedOrderStore((s) => s.orders)
  const activeOrderId = useCombinedOrderStore((s) => s.activeOrderId)
  const activateOrder = useCombinedOrderStore((s) => s.activateOrder)
  const removeItem = useCombinedOrderStore((s) => s.removeItem)
  const cancelOrder = useCombinedOrderStore((s) => s.cancelOrder)
  const [cobrando, setCobrando] = useState(false)
  // Mesa é do app do garçom (tela Mesas); aqui só pedido de balcão.
  const abertos = orders.filter((o) => !o.isTable)
  const pedido = abertos.find((o) => o.id === activeOrderId) ?? null

  function comandaDaCozinha(itens: CombinedOrderItem[], nomePedido: string) {
    const cozinha = itens.filter((i) => i.type === 'unit' && doCardapio.has(i.product_id))
    if (!cozinha.length) return
    imprimirConta({
      loja,
      mesa: `${nomePedido.toUpperCase()} - COZINHA`,
      itens: cozinha,
      total: Math.round(cozinha.reduce((s, i) => s + i.amount, 0) * 100) / 100,
      quando: new Date(),
    }).catch(() =>
      toast.error(`${nomePedido}: comanda da cozinha não imprimiu`, {
        duration: Infinity,
        action: { label: 'Imprimir', onClick: () => comandaDaCozinha(cozinha, nomePedido) },
      })
    )
  }

  return (
    <aside className="flex flex-col min-h-0 rounded-2xl bg-pdv-painel border border-pdv-borda overflow-hidden">
      <div className="flex items-center gap-2 px-4 pt-3 pb-2 overflow-x-auto scrollbar-hide shrink-0">
        {abertos.map((o) => (
          <button
            key={o.id}
            onClick={() => activateOrder(o.id)}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold ${
              o.id === activeOrderId ? 'bg-pdv-acento text-white' : 'bg-pdv-borda/60 text-pdv-suave hover:text-white'
            }`}
          >
            {o.name} · {brl(o.total)}
          </button>
        ))}
        {pedido && (
          <button
            onClick={() => activateOrder(null)}
            title="Começar outro pedido (este fica guardado)"
            className="shrink-0 flex items-center gap-1 rounded-lg border border-dashed border-pdv-borda2 px-2.5 py-1.5 text-xs text-pdv-suave hover:text-white"
          >
            <Plus className="w-3 h-3" /> Novo
          </button>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-4 [scrollbar-width:thin]">
        {!pedido ? (
          <div className="h-full flex flex-col items-center justify-center text-center gap-2 py-8 text-pdv-suave">
            <ShoppingBag className="w-10 h-10 opacity-60" />
            <p className="font-semibold text-white">Nenhum pedido aberto</p>
            <p className="text-sm">Toque num lanche ou pese o açaí.</p>
          </div>
        ) : (
          <ul className="divide-y divide-pdv-borda">
            {pedido.items.map((i) => (
              <li key={i.id} className="flex items-start gap-2 py-2.5">
                <span className="w-7 shrink-0 font-black text-pdv-destaque">
                  {i.type === 'unit' ? `${i.quantity}x` : '⚖'}
                </span>
                <span className="flex-1 text-sm text-white leading-snug">
                  {i.type === 'unit' ? i.product_name : descreverItem(i)}
                  {i.type === 'unit' && doCardapio.has(i.product_id) && (
                    <ChefHat className="inline w-3.5 h-3.5 ml-1 text-pdv-suave" aria-label="vai para a cozinha" />
                  )}
                </span>
                <span className="text-sm font-bold text-white">{brl(i.amount)}</span>
                <button
                  onClick={() => removeItem(pedido.id, i.id)}
                  aria-label="Tirar do pedido"
                  className="text-pdv-suave hover:text-red-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {pedido && (
        <div className="p-4 border-t border-pdv-borda space-y-2 shrink-0">
          <div className="flex items-baseline justify-between">
            <span className="text-pdv-suave">Total</span>
            <span className="text-3xl font-black text-white">{brl(pedido.total)}</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => cancelOrder(pedido.id)}
              aria-label="Cancelar pedido"
              className="rounded-xl border border-pdv-borda2 px-3 text-pdv-suave hover:text-red-400 hover:border-red-400"
            >
              <Trash2 className="w-5 h-5" />
            </button>
            <button
              disabled={!pedido.items.length}
              onClick={() => setCobrando(true)}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-pdv-destaque py-4 text-lg font-black text-pdv-fundo disabled:opacity-40 active:scale-[0.99]"
            >
              <Receipt className="w-5 h-5" /> Cobrar
            </button>
          </div>
        </div>
      )}

      <details className="border-t border-pdv-borda shrink-0 max-h-[40%] flex flex-col">
        <summary className="px-4 py-2.5 text-sm font-semibold text-white cursor-pointer select-none">Vendas do turno</summary>
        <div className="min-h-0 overflow-y-auto">
          <ShiftSalesContent />
        </div>
      </details>

      {pedido && cobrando && (
        <CombinedOrderPaymentModal
          order={pedido}
          open={cobrando}
          onClose={() => setCobrando(false)}
          aoPagar={(pagos) => comandaDaCozinha(pagos, pedido.name)}
        />
      )}
    </aside>
  )
}

export function PdvLanchonete() {
  const { data: loja } = useLocationData()
  const { data: itens = [] } = useCardapio()
  const peso = useScaleStore((s) => s.currentWeightGrams ?? 0)
  const [aba, setAba] = useState<'lanches' | 'acai'>('lanches')
  // Vai para a cozinha o que é do cardápio, menos bebida (sai do balcão).
  const doCardapio = useMemo(() => new Set(itens.filter((i) => !/bebida/i.test(i.secao)).map((i) => i.id)), [itens])
  const nome = loja?.brand_name ?? loja?.name ?? ''

  const abaCls = (on: boolean) =>
    `flex items-center gap-2 rounded-xl px-5 py-2.5 text-base font-black transition-colors ${
      on ? 'bg-pdv-acento text-white shadow' : 'text-pdv-suave hover:text-white'
    }`

  return (
    <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-4 min-h-0">
      <section className="flex flex-col min-h-0 rounded-2xl bg-pdv-painel border border-pdv-borda overflow-hidden">
        <div className="flex gap-1 p-1.5 m-3 mb-0 rounded-2xl bg-pdv-fundo/70 self-start">
          <button onClick={() => setAba('lanches')} className={abaCls(aba === 'lanches')}>
            🍔 Lanches
          </button>
          <button onClick={() => setAba('acai')} className={abaCls(aba === 'acai')} style={estiloTema('acai')}>
            🍧 Açaí
            {peso > 0 && aba !== 'acai' && (
              <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-xs text-white">{peso} g</span>
            )}
          </button>
        </div>
        {/* As duas abas ficam montadas: trocar não mexe na balança nem no que já foi pesado. */}
        <div className={aba === 'lanches' ? 'flex-1 min-h-0' : 'hidden'}>
          <Cardapio itens={itens} cor={loja?.delivery_cor ?? '#7A0B14'} />
        </div>
        <div className={aba === 'acai' ? 'flex-1 min-h-0' : 'hidden'}>
          <Acai />
        </div>
      </section>
      <Pedido loja={nome} doCardapio={doCardapio} />
    </div>
  )
}
