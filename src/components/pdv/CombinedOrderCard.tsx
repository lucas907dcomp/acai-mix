import { useState } from 'react'
import { X, ShoppingBag } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatCurrency } from '@/stores/saleStore'
import { useCombinedOrderStore } from '@/stores/combinedOrderStore'
import { CombinedOrderEditDialog } from './CombinedOrderEditDialog'
import type { CombinedOrder } from '@/stores/combinedOrderStore'

interface Props {
  order: CombinedOrder
  isActive: boolean
  onConfirmRequest: (orderId: string) => void
}

export function CombinedOrderCard({ order, isActive, onConfirmRequest }: Props) {
  const activateOrder = useCombinedOrderStore((s) => s.activateOrder)
  const cancelOrder = useCombinedOrderStore((s) => s.cancelOrder)
  const [confirmingCancel, setConfirmingCancel] = useState(false)
  const [showEdit, setShowEdit] = useState(false)

  function handleCardClick() {
    activateOrder(isActive ? null : order.id)
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
  }

  function handleCancelClick(e: React.MouseEvent) {
    e.stopPropagation()
    if (confirmingCancel) {
      cancelOrder(order.id)
    } else {
      setConfirmingCancel(true)
      setTimeout(() => setConfirmingCancel(false), 2500)
    }
  }

  return (
    <>
    <div
      onClick={handleCardClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && handleCardClick()}
      className={cn(
        'relative flex-shrink-0 cursor-pointer rounded-xl border px-3 py-2 transition-all max-w-[160px]',
        order.isTable ? 'min-w-[104px]' : 'min-w-[120px]',
        isActive
          ? 'border-amber-500 bg-amber-500/10'
          : 'border-pdv-borda bg-pdv-painel hover:border-pdv-acento'
      )}
    >
      {/* Cancel button: mesa vazia não tem o que cancelar */}
      {(!order.isTable || order.items.length > 0) && (
      <button
        onClick={handleCancelClick}
        className={cn(
          'absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center transition-colors z-10',
          confirmingCancel
            ? 'bg-red-500 text-white'
            : 'bg-pdv-borda text-pdv-suave hover:bg-red-500/80 hover:text-white'
        )}
        title={confirmingCancel ? 'Clique novamente para cancelar' : order.isTable ? 'Limpar mesa' : 'Cancelar pedido'}
        aria-label={order.isTable ? 'Limpar mesa' : 'Cancelar pedido'}
      >
        <X className="w-3 h-3" />
      </button>
      )}

      {/* Name */}
      <p className={cn('text-xs font-semibold truncate pr-1', isActive ? 'text-amber-400' : 'text-white')}>
        {order.name}
        {order.paidItems?.length ? <span className="text-[#10b981]"> · {order.paidItems.length} ✓</span> : null}
      </p>

      {/* Total */}
      <p className={cn('text-sm font-bold mt-0.5', isActive ? 'text-amber-300' : order.isTable && order.items.length === 0 ? 'text-[#6b4f91]' : 'text-[#10b981]')}>
        {formatCurrency(order.total)}
      </p>

      {/* Item count (abre edição) + pay button */}
      <div className="flex items-center justify-between mt-1">
        <button
          onClick={(e) => { e.stopPropagation(); setShowEdit(true) }}
          className="flex items-center gap-0.5 text-[10px] text-pdv-suave hover:text-white transition-colors"
          title="Ver e editar itens"
        >
          <ShoppingBag className="w-2.5 h-2.5" />
          {order.items.length} {order.items.length === 1 ? 'item' : 'itens'}
        </button>
        {order.items.length > 0 && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onConfirmRequest(order.id)
            }}
            className="text-[10px] text-amber-400 hover:text-amber-300 font-medium transition-colors"
            aria-label={`Pagar pedido ${order.name}`}
          >
            Pagar →
          </button>
        )}
      </div>
    </div>

    <CombinedOrderEditDialog
      open={showEdit}
      order={order}
      onClose={() => setShowEdit(false)}
    />
    </>
  )
}
