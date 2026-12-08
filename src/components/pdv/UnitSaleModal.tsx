import { useState } from 'react'
import { Minus, Plus, QrCode, CreditCard, Landmark, Banknote, ShoppingBag } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { supabase } from '@/lib/supabase'
import { queryClient } from '@/lib/queryClient'
import { useAuthStore } from '@/stores/authStore'
import { useShiftStore } from '@/stores/shiftStore'
import { useSyncStore } from '@/stores/syncStore'
import { formatCurrency } from '@/stores/saleStore'
import { useCombinedOrderStore } from '@/stores/combinedOrderStore'
import { getQuickValues } from '@/lib/quickValues'
import { cn } from '@/lib/utils'
import type { PaymentMethod, Product, Sale } from '@/types'
import type { Json } from '@/types/supabase'

interface Props {
  product: Product
  open: boolean
  onClose: () => void
}

const PAYMENT_METHODS: { method: PaymentMethod; label: string; Icon: React.ElementType }[] = [
  { method: 'pix', label: 'PIX', Icon: QrCode },
  { method: 'credit', label: 'Crédito', Icon: CreditCard },
  { method: 'debit', label: 'Débito', Icon: Landmark },
  { method: 'cash', label: 'Dinheiro', Icon: Banknote },
]

export function UnitSaleModal({ product, open, onClose }: Props) {
  const [qty, setQty] = useState(1)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null)
  const [amountReceived, setAmountReceived] = useState<number | null>(null)
  const [isConfirming, setIsConfirming] = useState(false)

  const profile = useAuthStore((s) => s.profile)
  const activeShift = useShiftStore((s) => s.activeShift)

  const activeOrderId = useCombinedOrderStore((s) => s.activeOrderId)
  const orders = useCombinedOrderStore((s) => s.orders)
  const addUnitItem = useCombinedOrderStore((s) => s.addUnitItem)
  const activeOrder = activeOrderId ? orders.find((o) => o.id === activeOrderId) : null

  const unitPrice = product.unit_price ?? 0
  const total = Math.round(unitPrice * qty * 100) / 100
  const change =
    paymentMethod === 'cash' && amountReceived !== null
      ? Math.round((amountReceived - total) * 100) / 100
      : null
  const isInsufficient = paymentMethod === 'cash' && amountReceived !== null && amountReceived < total
  const canConfirm =
    paymentMethod !== null &&
    (paymentMethod !== 'cash' || (amountReceived !== null && amountReceived >= total)) &&
    !isConfirming

  function handleClose() {
    setQty(1)
    setPaymentMethod(null)
    setAmountReceived(null)
    onClose()
  }

  function handleAddToOrder() {
    if (!activeOrderId) return
    addUnitItem({
      type: 'unit',
      product_id: product.id,
      product_name: product.name,
      quantity: qty,
      unit_price: unitPrice,
      amount: total,
    })
    toast.success(`${product.name} adicionado ao pedido "${activeOrder?.name}"`)
    handleClose()
  }

  async function handleConfirm() {
    if (!canConfirm || !activeShift || !profile) return
    setIsConfirming(true)

    const sale: Sale = {
      id: crypto.randomUUID(),
      shift_id: activeShift.id,
      location_id: profile.location_id,
      weight_grams: 0,
      weight_source: 'manual',
      price_per_gram: 0,
      amount: total,
      payment_method: paymentMethod!,
      amount_received: paymentMethod === 'cash' ? amountReceived : null,
      change_returned: paymentMethod === 'cash' ? change : null,
      sync_reconciled: false,
      synced_at: null,
      created_offline: false,
      created_at: new Date().toISOString(),
      has_casquinha: false,
      product_id: product.id,
      quantity: qty,
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { status: _s, cancelled_at: _ca, cancelled_by: _cb, payment_split: _ps, ...saleInsertBase } = sale
    const saleInsert = { ...saleInsertBase, payment_split: sale.payment_split as unknown as Json | null }

    try {
      const { error } = await supabase.from('sales').insert(saleInsert)
      if (error) throw error

      useShiftStore.getState().updateTotals(sale.amount, sale.payment_method)
      queryClient.invalidateQueries({ queryKey: ['shift-sales'] })
      toast.success(`Venda confirmada! ${formatCurrency(total)}`)
      handleClose()
    } catch (err) {
      const isNetworkError = !navigator.onLine || err instanceof TypeError
      if (isNetworkError) {
        await useSyncStore.getState().addPending({ ...sale, created_offline: true })
        useShiftStore.getState().updateTotals(sale.amount, sale.payment_method)
        toast.error('Sem conexão. Venda salva offline.')
        handleClose()
      } else {
        const msg =
          err instanceof Error
            ? err.message
            : typeof err === 'object' && err !== null && 'message' in err
              ? String((err as { message: unknown }).message)
              : 'Erro desconhecido'
        toast.error(`Erro ao confirmar venda: ${msg}`)
      }
    } finally {
      setIsConfirming(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleClose() }}>
      <DialogContent className="bg-pdv-painel border-pdv-borda text-white max-w-sm w-full">
        <DialogHeader>
          <DialogTitle className="text-white text-lg">{product.name}</DialogTitle>
          <p className="text-pdv-suave text-sm">{formatCurrency(unitPrice)} por unidade</p>
        </DialogHeader>

        {/* Quantity selector */}
        <div className="flex items-center justify-between gap-4 bg-pdv-fundo rounded-xl p-4">
          <button
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={qty <= 1}
            className="w-10 h-10 rounded-full bg-pdv-borda text-white flex items-center justify-center hover:bg-pdv-acento disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>
          <div className="text-center">
            <span className="text-4xl font-bold text-white">{qty}</span>
            <p className="text-xs text-pdv-suave mt-0.5">unidade{qty !== 1 ? 's' : ''}</p>
          </div>
          <button
            onClick={() => setQty((q) => Math.min(99, q + 1))}
            disabled={qty >= 99}
            className="w-10 h-10 rounded-full bg-pdv-borda text-white flex items-center justify-center hover:bg-pdv-acento disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Total */}
        <div className="flex items-baseline justify-between px-1">
          <span className="text-sm text-pdv-suave">Total</span>
          <span className="text-3xl font-bold text-white">{formatCurrency(total)}</span>
        </div>

        {/* Combined order mode: skip payment, show add button */}
        {activeOrder ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/40">
              <ShoppingBag className="w-4 h-4 text-amber-400 flex-shrink-0" />
              <span className="text-amber-300 text-sm">
                Adicionando ao pedido <strong>{activeOrder.name}</strong>
              </span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleClose}
                className="flex-1 py-3 rounded-xl border border-pdv-borda text-pdv-suave text-sm hover:bg-pdv-borda hover:text-white transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleAddToOrder}
                className="flex-1 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-sm transition-colors"
              >
                Adicionar ao Pedido
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Payment method */}
            <div className="space-y-2">
              <p className="text-sm font-medium text-pdv-suave">Forma de pagamento</p>
              <div className="grid grid-cols-2 gap-2">
                {PAYMENT_METHODS.map(({ method, label, Icon }) => (
                  <button
                    key={method}
                    onClick={() => {
                      setPaymentMethod(method)
                      if (method !== 'cash') setAmountReceived(null)
                    }}
                    aria-pressed={paymentMethod === method}
                    className={cn(
                      'flex items-center gap-2 px-3 py-3 rounded-xl border font-medium text-sm transition-all',
                      paymentMethod === method
                        ? 'bg-[#10b981]/10 border-[#10b981] text-[#10b981]'
                        : 'bg-pdv-fundo border-pdv-borda text-pdv-suave hover:border-pdv-acento hover:text-white'
                    )}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Cash flow */}
            {paymentMethod === 'cash' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {getQuickValues(total).map((v) => (
                    <button
                      key={v}
                      onClick={() => setAmountReceived(v)}
                      className={cn(
                        'px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors',
                        amountReceived === v
                          ? 'bg-[#10b981]/10 border-[#10b981] text-[#10b981]'
                          : 'bg-pdv-fundo border-pdv-borda text-pdv-suave hover:border-pdv-acento hover:text-white'
                      )}
                    >
                      {formatCurrency(v)}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min={total}
                  value={amountReceived ?? ''}
                  onChange={(e) => {
                    if (e.target.value === '') { setAmountReceived(null); return }
                    const val = parseFloat(e.target.value)
                    if (!isNaN(val) && val >= 0) setAmountReceived(val)
                  }}
                  placeholder={`Mín. ${formatCurrency(total)}`}
                  className={cn(
                    'w-full px-3 py-2 rounded-lg bg-pdv-fundo border text-white placeholder-pdv-borda2 focus:outline-none focus:ring-2 focus:ring-pdv-acento text-lg',
                    isInsufficient ? 'border-red-500' : 'border-pdv-borda'
                  )}
                />
                {isInsufficient && (
                  <p className="text-red-400 text-xs">Valor insuficiente. Mínimo: {formatCurrency(total)}</p>
                )}
                {change !== null && change >= 0 && (
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm text-pdv-suave">Troco</span>
                    <span className="text-3xl font-bold text-[#10b981]">{formatCurrency(change)}</span>
                  </div>
                )}
              </div>
            )}

            {/* Confirm / Cancel */}
            <div className="flex gap-2 pt-1">
              <button
                onClick={handleClose}
                className="flex-1 py-3 rounded-xl border border-pdv-borda text-pdv-suave text-sm hover:bg-pdv-borda hover:text-white transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirm}
                disabled={!canConfirm}
                className="flex-1 py-3 rounded-xl bg-pdv-acento text-white text-sm font-semibold hover:bg-[#5B2D8E] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {isConfirming ? 'Confirmando...' : 'Confirmar venda'}
              </button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
