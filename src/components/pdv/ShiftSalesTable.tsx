import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { PenLine, Printer, WifiOff } from 'lucide-react'
import { toast } from 'sonner'
import { contaDaVenda, imprimirConta } from '@/lib/imprimirConta'
import { useTableCount } from '@/hooks/useTableCount'
import { useLocationData } from '@/hooks/useLocationData'
import { useShiftTotalsVisible } from '@/hooks/useFinanceEnabled'
import { supabase } from '@/lib/supabase'
import { useShiftStore } from '@/stores/shiftStore'
import { useSyncStore } from '@/stores/syncStore'
import { formatCurrency } from '@/stores/saleStore'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import type { SaleWithProduct } from '@/types'
import type { PendingSale } from '@/providers/sync/DexieDatabase'

export async function fetchShiftSales(shiftId: string): Promise<SaleWithProduct[]> {
  const { data, error } = await supabase
    .from('sales')
    .select('*, products(name, product_type)')
    .eq('shift_id', shiftId)
    .eq('status', 'COMPLETED')
    .order('created_at', { ascending: false })
    .limit(20)

  if (error) throw error
  return data as SaleWithProduct[]
}

const METHOD_LABEL: Record<string, string> = {
  pix: 'PIX',
  credit: 'Crédito',
  debit: 'Débito',
  cash: 'Dinheiro',
}

const fmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

function OfflinePendingRow({
  sale,
  onCancel,
}: {
  sale: PendingSale
  onCancel: (sale: PendingSale) => void
}) {
  return (
    <tr className="border-t border-pdv-fundo bg-yellow-900/10">
      <td className="px-3 py-2 text-pdv-suave tabular-nums">
        {new Date(sale.created_at).toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
        })}
      </td>
      <td className="px-3 py-2 text-right text-white tabular-nums">
        <span>{sale.weight_grams}g</span>
        {sale.weight_source === 'manual' && (
          <PenLine
            className="inline-block w-3 h-3 ml-1 text-yellow-400"
            aria-label="Peso digitado manualmente"
          />
        )}
      </td>
      <td className="px-3 py-2 text-right text-yellow-400 font-medium tabular-nums">
        {formatCurrency(sale.amount)}
      </td>
      <td className="px-3 py-2 text-pdv-suave text-xs">
        {METHOD_LABEL[sale.payment_method] ?? sale.payment_method}
      </td>
      <td className="px-3 py-2 text-right">
        <button
          onClick={() => onCancel(sale)}
          className="text-xs text-red-400/70 hover:text-red-400 transition-colors"
        >
          ×
        </button>
      </td>
    </tr>
  )
}

export function ShiftSalesContent() {
  const activeShift = useShiftStore((s) => s.activeShift)
  const pendingSales = useSyncStore((s) => s.pendingSales)
  const cancelPending = useSyncStore((s) => s.cancelPending)
  const [confirmOffline, setConfirmOffline] = useState<PendingSale | null>(null)
  const [isCancelling, setIsCancelling] = useState(false)
  // Mesmo critério da conta da mesa: só loja com mesas imprime.
  const canPrint = !!useTableCount()
  const location = useLocationData().data
  const totalsVisible = useShiftTotalsVisible()

  const { data: syncedSales = [], isLoading } = useQuery({
    queryKey: ['shift-sales', activeShift?.id],
    queryFn: () => fetchShiftSales(activeShift!.id),
    enabled: !!activeShift && activeShift.status !== 'provisional',
    refetchInterval: 10_000,
  })

  const shiftPending = pendingSales.filter((s) => s.shift_id === activeShift?.id)

  const allSales = [...syncedSales]
  const syncedTotal = syncedSales.reduce((sum, s) => sum + s.amount, 0)
  const pendingTotal = shiftPending.reduce((sum, s) => sum + s.amount, 0)
  const combinedTotal = syncedTotal + pendingTotal
  const combinedCount = allSales.length + shiftPending.length

  async function handleCancelOffline() {
    if (!confirmOffline) return
    setIsCancelling(true)
    await cancelPending(confirmOffline.id)
    setIsCancelling(false)
    setConfirmOffline(null)
  }

  return (
    <>
      <div className="flex-1 overflow-y-auto min-h-0">
        {isLoading && shiftPending.length === 0 ? (
          <div className="flex items-center justify-center h-24 text-pdv-suave text-sm">
            Carregando...
          </div>
        ) : combinedCount === 0 ? (
          <div className="flex items-center justify-center h-24 text-pdv-borda2 text-sm">
            Nenhuma venda neste turno
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-pdv-painel">
              <tr className="text-pdv-suave text-xs">
                <th className="px-3 py-2 text-left font-medium">Hora</th>
                <th className="px-3 py-2 text-right font-medium">Peso</th>
                <th className="px-3 py-2 text-right font-medium">Valor</th>
                <th className="px-3 py-2 text-left font-medium">Pag.</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {shiftPending.length > 0 && (
                <>
                  <tr>
                    <td
                      colSpan={5}
                      className="px-3 py-1 bg-yellow-900/20 border-t border-pdv-fundo"
                    >
                      <span className="flex items-center gap-1 text-xs text-yellow-400/80">
                        <WifiOff className="w-3 h-3" />
                        Pendente offline
                      </span>
                    </td>
                  </tr>
                  {shiftPending.map((s) => (
                    <OfflinePendingRow key={s.id} sale={s} onCancel={setConfirmOffline} />
                  ))}
                </>
              )}
              {syncedSales.map((sale) => (
                <tr
                  key={sale.id}
                  className="border-t border-pdv-fundo hover:bg-pdv-fundo/50 transition-colors"
                >
                  <td className="px-3 py-2 text-pdv-suave tabular-nums">
                    {new Date(sale.created_at).toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="px-3 py-2 text-right text-white tabular-nums">
                    <span>{sale.weight_grams}g</span>
                    {sale.weight_source === 'manual' && (
                      <PenLine
                        className="inline-block w-3 h-3 ml-1 text-yellow-400"
                        aria-label="Peso digitado manualmente"
                      />
                    )}
                  </td>
                  <td className="px-3 py-2 text-right text-[#10b981] font-medium tabular-nums">
                    {formatCurrency(sale.amount)}
                  </td>
                  <td className="px-3 py-2 text-pdv-suave text-xs">
                    {METHOD_LABEL[sale.payment_method] ?? sale.payment_method}
                  </td>
                  <td className="px-1 py-2 text-right">
                    {canPrint && (
                      <button
                        onClick={() =>
                          imprimirConta(contaDaVenda(sale, location?.brand_name ?? location?.name ?? '')).catch(() =>
                            toast.error('A impressora não respondeu. Veja se ela está ligada e tente de novo.')
                          )
                        }
                        className="p-1 text-pdv-suave hover:text-amber-400 transition-colors"
                        title="Imprimir conta desta venda"
                        aria-label="Imprimir conta desta venda"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {totalsVisible && combinedCount > 0 && (
        <div className="px-4 py-3 border-t border-pdv-borda flex items-center justify-between shrink-0">
          <span className="text-xs text-pdv-suave">{combinedCount} venda{combinedCount !== 1 ? 's' : ''}</span>
          <span className="text-sm font-semibold text-[#10b981]">{fmt.format(combinedTotal)}</span>
        </div>
      )}

      <Dialog
        open={!!confirmOffline}
        onOpenChange={(open) => { if (!open) setConfirmOffline(null) }}
      >
        <DialogContent className="bg-pdv-painel border-pdv-borda text-white max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-white">Remover venda offline</DialogTitle>
          </DialogHeader>
          {confirmOffline && (
            <div className="space-y-3 py-1">
              <p className="text-sm text-pdv-suave">
                Remover esta venda ainda não sincronizada?
              </p>
              <div className="rounded-lg bg-pdv-fundo border border-pdv-borda p-3 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-pdv-suave">Valor</span>
                  <span className="text-white font-medium">{fmt.format(confirmOffline.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-pdv-suave">Pagamento</span>
                  <span className="text-white">{METHOD_LABEL[confirmOffline.payment_method]}</span>
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <DialogClose asChild>
              <button className="px-4 py-2 text-sm text-pdv-suave hover:text-white rounded-lg hover:bg-pdv-borda transition-colors">
                Voltar
              </button>
            </DialogClose>
            <button
              onClick={handleCancelOffline}
              disabled={isCancelling}
              className="px-4 py-2 text-sm bg-red-900/40 text-red-400 hover:bg-red-900/60 hover:text-red-300 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCancelling ? 'Removendo...' : 'Confirmar remoção'}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export function ShiftSalesTable() {
  return (
    <div className="flex flex-col h-full rounded-xl bg-pdv-painel border border-pdv-borda overflow-hidden">
      <div className="px-4 py-3 border-b border-pdv-borda">
        <h3 className="text-sm font-semibold text-white">Vendas do turno</h3>
      </div>
      <ShiftSalesContent />
    </div>
  )
}
