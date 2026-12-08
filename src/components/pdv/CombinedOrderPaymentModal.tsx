import { useEffect, useRef, useState } from 'react'
import { Check, QrCode, CreditCard, Landmark, Banknote, Printer, ShoppingBag, SplitSquareHorizontal, X } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { formatCurrency } from '@/stores/saleStore'
import { separarItens, useCombinedOrderStore } from '@/stores/combinedOrderStore'
import { getQuickValues } from '@/lib/quickValues'
import { toast } from 'sonner'
import { descreverItem, imprimirConta } from '@/lib/imprimirConta'
import { KEY_TO_PAYMENT } from '@/hooks/usePdvKeyboard'
import { useTableCount } from '@/hooks/useTableCount'
import { useLocationData } from '@/hooks/useLocationData'
import { usePayByItem } from '@/hooks/useFinanceEnabled'
import { PaidItems } from './PaidItems'
import type { CombinedOrder, CombinedOrderItem, EscolhaItens } from '@/stores/combinedOrderStore'
import type { PaymentMethod, PaymentSplitItem } from '@/types'

interface Props {
  order: CombinedOrder
  open: boolean
  onClose: () => void
  /** Depois de cada pagamento que deu certo, com os itens pagos (a comanda da cozinha sai daqui). */
  aoPagar?: (itens: CombinedOrderItem[]) => void
}

const METHODS_INFO: { method: PaymentMethod; label: string; Icon: React.ElementType }[] = [
  { method: 'pix',    label: 'PIX',      Icon: QrCode },
  { method: 'credit', label: 'Crédito',  Icon: CreditCard },
  { method: 'debit',  label: 'Débito',   Icon: Landmark },
  { method: 'cash',   label: 'Dinheiro', Icon: Banknote },
]

/** Uma linha por unidade: "3x Água" vira três, cada uma paga por quem quiser. */
const linhasDe = (order: CombinedOrder) =>
  order.items.flatMap((item) =>
    item.type === 'unit' && item.quantity > 1
      ? Array.from({ length: item.quantity }, (_, n) => ({
          key: `${item.id}:${n}`,
          id: item.id,
          texto: item.product_name,
          valor: item.unit_price,
        }))
      : [{ key: `${item.id}:0`, id: item.id, texto: descreverItem(item), valor: item.amount }]
  )

export function CombinedOrderPaymentModal({ order, open, onClose, aoPagar }: Props) {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null)
  const [amountReceived, setAmountReceived] = useState<number | null>(null)
  // Split state
  const [secondMethod, setSecondMethod]   = useState<PaymentMethod | null>(null)
  const [secondAmount, setSecondAmount]   = useState<number | null>(null)
  const [secondAmountReceived, setSecondAmountReceived] = useState<number | null>(null)
  const [isConfirming, setIsConfirming] = useState(false)

  const confirmOrder = useCombinedOrderStore((s) => s.confirmOrder)
  const canPrint = !!useTableCount()
  const location = useLocationData().data

  // Pagar por partes: guarda o que foi DESMARCADO, então abre com tudo marcado.
  const payByItem = usePayByItem()
  const [fora, setFora] = useState<ReadonlySet<string>>(new Set())
  const primeiraForma = useRef<HTMLButtonElement>(null)
  const linhas = linhasDe(order)
  const marcadas = payByItem ? linhas.filter((l) => !fora.has(l.key)) : linhas
  const parcial = marcadas.length < linhas.length
  const escolha: EscolhaItens = {}
  for (const l of marcadas) escolha[l.id] = (escolha[l.id] ?? 0) + 1
  const itens = parcial ? separarItens(order.items, escolha).pagos : order.items

  const jaPago = (order.paidItems ?? []).reduce((s, i) => s + i.amount, 0)

  const total = parcial ? Math.round(itens.reduce((s, i) => s + i.amount, 0) * 100) / 100 : order.total
  const isSplit = secondMethod !== null && secondAmount !== null
  const firstPortion = isSplit ? total - secondAmount! : total
  const cashPortion = isSplit
    ? (paymentMethod === 'cash' ? firstPortion : secondMethod === 'cash' ? secondAmount : null)
    : (paymentMethod === 'cash' ? total : null)

  const change = cashPortion !== null && amountReceived !== null
    ? Math.round(amountReceived * 100 - cashPortion * 100) / 100
    : null
  const secondChange = isSplit && secondMethod === 'cash' && secondAmount !== null && secondAmountReceived !== null
    ? Math.round(secondAmountReceived * 100 - secondAmount * 100) / 100
    : null

  const isInsufficient = paymentMethod === 'cash' && cashPortion !== null && amountReceived !== null && amountReceived < cashPortion
  const secondInsufficient = isSplit && secondMethod === 'cash' && secondAmount !== null && secondAmountReceived !== null && secondAmountReceived < secondAmount

  const splitIncomplete = isSplit && (secondAmount === null || secondAmount <= 0 || secondAmount >= total)
  const canConfirm =
    paymentMethod !== null &&
    marcadas.length > 0 &&
    !splitIncomplete &&
    !isInsufficient &&
    !secondInsufficient &&
    (!isSplit || (secondAmount !== null && secondAmount > 0)) &&
    (paymentMethod !== 'cash' || !isSplit || amountReceived !== null) &&
    (paymentMethod !== 'cash' || isSplit || amountReceived !== null) &&
    (!(isSplit && secondMethod === 'cash') || secondAmountReceived !== null) &&
    !isConfirming

  function selectMethod(method: PaymentMethod) {
    if (method === secondMethod) { setSecondMethod(null); setSecondAmount(null); setSecondAmountReceived(null) }
    setPaymentMethod(method)
    if (method !== 'cash') setAmountReceived(null)
  }

  // Mesmos atalhos do caixa: 1 a 4 escolhem a forma, Enter finaliza.
  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.repeat) return
      const method = KEY_TO_PAYMENT[e.key]
      if (method && !(document.activeElement instanceof HTMLInputElement)) {
        e.preventDefault()
        selectMethod(method)
      } else if (e.key === 'Enter' && canConfirm) {
        e.preventDefault()
        handleConfirm()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  })

  // Mudou o que está sendo pago, mudou o total: troco e divisão antigos não valem.
  function escolher(novo: ReadonlySet<string>) {
    setFora(novo)
    setAmountReceived(null)
    setSecondMethod(null)
    setSecondAmount(null)
    setSecondAmountReceived(null)
  }

  function alternar(key: string) {
    const novo = new Set(fora)
    if (!novo.delete(key)) novo.add(key)
    escolher(novo)
  }

  const todasFora = () => new Set(linhas.map((l) => l.key))

  function limparPagamento() {
    setPaymentMethod(null)
    setAmountReceived(null)
    setSecondMethod(null)
    setSecondAmount(null)
    setSecondAmountReceived(null)
  }

  function handleClose() {
    limparPagamento()
    setFora(new Set())
    onClose()
  }

  async function handleConfirm() {
    if (!canConfirm || !paymentMethod) return
    setIsConfirming(true)
    try {
      const paymentSplit: PaymentSplitItem[] | null = isSplit
        ? [{ method: paymentMethod, amount: firstPortion }, { method: secondMethod!, amount: secondAmount! }]
        : null
      const cashReceived = cashPortion !== null ? amountReceived : isSplit && secondMethod === 'cash' ? secondAmountReceived : null
      const pagos = itens
      const ok = await confirmOrder(order.id, paymentMethod, cashReceived, paymentSplit, parcial ? escolha : undefined)
      if (ok) aoPagar?.(pagos)
      if (!parcial) return handleClose()
      if (!ok) return
      // Ainda tem gente para pagar: fica aberto, nada marcado, para o próximo escolher.
      limparPagamento()
      const resto = useCombinedOrderStore.getState().orders.find((o) => o.id === order.id)
      setFora(new Set(resto ? linhasDe(resto).map((l) => l.key) : []))
    } finally {
      setIsConfirming(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleClose() }}>
      <DialogContent
        className={cn(
          'bg-pdv-painel border-pdv-borda text-white max-w-sm w-full',
          payByItem && 'max-h-[96dvh] overflow-y-auto'
        )}
        onOpenAutoFocus={(e) => {
          // Com os itens clicáveis no topo, o foco inicial cairia neles e um Enter
          // a mais desmarcaria um item sem ninguém ver.
          if (!payByItem) return
          e.preventDefault()
          primeiraForma.current?.focus()
        }}
      >
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-amber-400" />
            {order.name}
          </DialogTitle>
        </DialogHeader>

        {/* Items summary */}
        {payByItem ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-1 text-xs text-pdv-suave">
              <span>{jaPago > 0 ? `Já pago: ${formatCurrency(jaPago)}` : 'Marque o que vai ser pago agora'}</span>
              {linhas.length > 1 && (
                <button
                  onClick={() => escolher(parcial ? new Set() : todasFora())}
                  onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }}
                  className="text-amber-400 hover:text-amber-300 font-medium"
                >
                  {parcial ? 'Marcar todos' : 'Desmarcar todos'}
                </button>
              )}
            </div>
            {/* Dinheiro e divisão ocupam a tela: só aí a lista encolhe. */}
            <div
              className={cn(
                'bg-pdv-fundo rounded-xl p-1.5 space-y-1 overflow-y-auto',
                paymentMethod === 'cash' || secondMethod !== null
                  ? 'max-h-40 [@media(max-height:800px)]:max-h-[8.75rem]'
                  : 'max-h-60'
              )}
            >
              {linhas.map((l) => {
                const marcada = !fora.has(l.key)
                return (
                  <button
                    key={l.key}
                    role="checkbox"
                    aria-checked={marcada}
                    onClick={() => alternar(l.key)}
                    // Enter confirma o pagamento; quem marca é o clique ou o espaço.
                    onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }}
                    className={cn(
                      'w-full flex items-center gap-2 px-2 py-2 rounded-lg text-sm text-left transition-colors',
                      marcada ? 'bg-amber-500/10 text-white' : 'text-pdv-suave hover:bg-pdv-borda'
                    )}
                  >
                    <span
                      className={cn(
                        'w-4 h-4 rounded border flex items-center justify-center shrink-0',
                        marcada ? 'bg-amber-500 border-amber-500 text-pdv-painel' : 'border-pdv-suave'
                      )}
                    >
                      {marcada && <Check className="w-3 h-3" strokeWidth={3} />}
                    </span>
                    <span className="flex-1 truncate">{l.texto}</span>
                    <span className="font-medium">{formatCurrency(l.valor)}</span>
                  </button>
                )
              })}
              <PaidItems items={order.paidItems} />
            </div>
          </div>
        ) : (
        <div className="bg-pdv-fundo rounded-xl p-3 space-y-1.5 max-h-36 overflow-y-auto">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between items-center text-sm">
              <span className="text-pdv-suave truncate max-w-[60%]">
                {descreverItem(item)}
              </span>
              <span className="text-white font-medium">{formatCurrency(item.amount)}</span>
            </div>
          ))}
        </div>
        )}

        {/* Total */}
        <div className="flex items-baseline justify-between px-1">
          <span className="text-sm text-pdv-suave">
            {marcadas.length === 0 ? `Marque os itens · falta ${formatCurrency(order.total)}` : parcial ? `Agora · fica ${formatCurrency(Math.round((order.total - total) * 100) / 100)} na conta` : jaPago > 0 ? 'Falta pagar' : 'Total'}
          </span>
          <span className="text-3xl font-bold text-amber-400">{formatCurrency(total)}</span>
        </div>

        {/* Payment method */}
        <div className="space-y-2">
          <p className="text-sm font-medium text-pdv-suave">Forma de pagamento</p>
          <div className="grid grid-cols-2 gap-2">
            {METHODS_INFO.map(({ method, label, Icon }, i) => (
              <button
                key={method}
                ref={i === 0 ? primeiraForma : undefined}
                onClick={() => selectMethod(method)}
                aria-pressed={paymentMethod === method}
                className={cn(
                  'flex items-center gap-2 px-3 py-3 rounded-xl border font-medium text-sm transition-all',
                  paymentMethod === method
                    ? 'bg-amber-500/10 border-amber-500 text-amber-400'
                    : 'bg-pdv-fundo border-pdv-borda text-pdv-suave hover:border-pdv-acento hover:text-white'
                )}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                {label}
                <kbd className="ml-auto text-[10px] opacity-60">{i + 1}</kbd>
              </button>
            ))}
          </div>

          {/* Split toggle */}
          {paymentMethod && !secondMethod && (
            <button
              onClick={() => setSecondMethod(METHODS_INFO.find((m) => m.method !== paymentMethod)!.method)}
              className="flex items-center gap-1.5 text-xs text-pdv-suave hover:text-white transition-colors"
            >
              <SplitSquareHorizontal className="w-3.5 h-3.5" />
              Dividir pagamento
            </button>
          )}

          {/* Split section */}
          {paymentMethod && secondMethod !== null && (
            <div className="rounded-xl border border-pdv-borda p-3 space-y-3 bg-pdv-fundo/50">
              <div className="flex items-center justify-between">
                <p className="text-xs text-pdv-suave">Dividir com</p>
                <button onClick={() => { setSecondMethod(null); setSecondAmount(null); setSecondAmountReceived(null) }} className="text-pdv-suave hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {METHODS_INFO.filter((m) => m.method !== paymentMethod).map(({ method, label, Icon }) => (
                  <button
                    key={method}
                    onClick={() => { setSecondMethod(method); setSecondAmount(null); setSecondAmountReceived(null) }}
                    aria-pressed={secondMethod === method}
                    className={cn(
                      'flex items-center gap-2 px-3 py-2.5 rounded-xl border font-medium text-sm transition-all',
                      secondMethod === method
                        ? 'bg-amber-500/10 border-amber-500 text-amber-400'
                        : 'bg-pdv-fundo border-pdv-borda text-pdv-suave hover:border-pdv-acento hover:text-white'
                    )}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    {label}
                  </button>
                ))}
              </div>
              <div className="space-y-1">
                <label className="text-xs text-pdv-suave">
                  Quanto vai no {METHODS_INFO.find((m) => m.method === secondMethod)?.label}?
                </label>
                <input
                  type="number" inputMode="decimal" step="0.01" min="0.01" max={total - 0.01}
                  value={secondAmount ?? ''}
                  onChange={(e) => {
                    if (e.target.value === '') { setSecondAmount(null); return }
                    const val = parseFloat(e.target.value)
                    if (!isNaN(val) && val > 0) setSecondAmount(val)
                  }}
                  placeholder="R$ 0,00"
                  className="w-full px-3 py-2 rounded-lg bg-pdv-fundo border border-pdv-borda text-white placeholder-pdv-borda2 focus:outline-none focus:ring-1 focus:ring-amber-500 text-sm"
                />
                {secondAmount !== null && secondAmount > 0 && (
                  <p className="text-xs text-pdv-suave">
                    Restante no {METHODS_INFO.find((m) => m.method === paymentMethod)?.label}:{' '}
                    <span className="text-white font-medium">{formatCurrency(total - secondAmount)}</span>
                  </p>
                )}
              </div>
              {secondMethod === 'cash' && secondAmount !== null && secondAmount > 0 && (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {getQuickValues(secondAmount).map((v) => (
                      <button key={v} onClick={() => setSecondAmountReceived(v)}
                        className={cn('px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors',
                          secondAmountReceived === v ? 'bg-amber-500/10 border-amber-500 text-amber-400' : 'bg-pdv-fundo border-pdv-borda text-pdv-suave hover:border-pdv-acento hover:text-white'
                        )}>
                        {formatCurrency(v)}
                      </button>
                    ))}
                  </div>
                  <input type="number" inputMode="decimal" step="0.01" min={secondAmount}
                    value={secondAmountReceived ?? ''}
                    onChange={(e) => {
                      if (e.target.value === '') { setSecondAmountReceived(null); return }
                      const val = parseFloat(e.target.value)
                      if (!isNaN(val) && val >= 0) setSecondAmountReceived(val)
                    }}
                    placeholder={`Mín. ${formatCurrency(secondAmount)}`}
                    className={cn('w-full px-3 py-2 rounded-lg bg-pdv-fundo border text-white placeholder-pdv-borda2 focus:outline-none focus:ring-1 focus:ring-amber-500',
                      secondInsufficient ? 'border-red-500' : 'border-pdv-borda')}
                  />
                  {secondChange !== null && secondChange >= 0 && (
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-pdv-suave">Troco</span>
                      <span className="text-2xl font-bold text-[#10b981]">{formatCurrency(secondChange)}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Cash flow — first method */}
        {paymentMethod === 'cash' && cashPortion !== null && (
          <div className="space-y-3">
            <p className="text-xs text-pdv-suave">
              Valor recebido em dinheiro{isSplit ? ` (parcela: ${formatCurrency(cashPortion)})` : ''}
            </p>
            <div className="flex flex-wrap gap-2">
              {getQuickValues(cashPortion).map((v) => (
                <button key={v} onClick={() => setAmountReceived(v)}
                  className={cn('px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors',
                    amountReceived === v ? 'bg-amber-500/10 border-amber-500 text-amber-400' : 'bg-pdv-fundo border-pdv-borda text-pdv-suave hover:border-pdv-acento hover:text-white'
                  )}>
                  {formatCurrency(v)}
                </button>
              ))}
            </div>
            <input type="number" inputMode="decimal" step="0.01" min={cashPortion}
              autoFocus
              value={amountReceived ?? ''}
              onChange={(e) => {
                if (e.target.value === '') { setAmountReceived(null); return }
                const val = parseFloat(e.target.value)
                if (!isNaN(val) && val >= 0) setAmountReceived(val)
              }}
              placeholder={`Mín. ${formatCurrency(cashPortion)}`}
              className={cn('w-full px-3 py-2 rounded-lg bg-pdv-fundo border text-white placeholder-pdv-borda2 focus:outline-none focus:ring-2 focus:ring-amber-500 text-lg',
                isInsufficient ? 'border-red-500' : 'border-pdv-borda')}
            />
            {isInsufficient && <p className="text-red-400 text-xs">Valor insuficiente. Mínimo: {formatCurrency(cashPortion)}</p>}
            {change !== null && change >= 0 && (
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-pdv-suave">Troco</span>
                <span className="text-3xl font-bold text-[#10b981]">{formatCurrency(change)}</span>
              </div>
            )}
          </div>
        )}

        {canPrint && (
          <button
            onClick={() =>
              imprimirConta({
                loja: location?.brand_name ?? location?.name ?? '',
                mesa: order.name,
                itens: itens.length > 0 ? itens : order.items,
                total: itens.length > 0 ? total : order.total,
                quando: new Date(),
              }).catch(() => toast.error('A impressora não respondeu. Veja se ela está ligada e tente de novo.'))
            }
            className="flex items-center justify-center gap-2 py-3 rounded-xl border border-amber-500/50 text-amber-400 text-sm font-medium hover:bg-amber-500/10 transition-colors"
          >
            <Printer className="w-4 h-4" />
            {parcial && itens.length > 0 ? 'Imprimir só os marcados' : 'Imprimir conta'}
          </button>
        )}

        {/* Confirm / Cancel */}
        <div className={cn('flex gap-2 pt-1', payByItem && 'sticky -bottom-6 -mb-6 pb-6 bg-pdv-painel')}>
          <button
            onClick={handleClose}
            className="flex-1 py-3 rounded-xl border border-pdv-borda text-pdv-suave text-sm hover:bg-pdv-borda hover:text-white transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            disabled={!canConfirm}
            className="flex-1 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-sm transition-colors"
          >
            {isConfirming
              ? 'Confirmando...'
              : parcial && marcadas.length > 0
                ? `Pagar ${marcadas.length} de ${linhas.length}`
                : 'Confirmar Pedido'}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
