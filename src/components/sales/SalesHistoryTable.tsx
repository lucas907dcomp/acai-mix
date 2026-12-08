import { useState } from 'react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import { useAuthStore } from '@/stores/authStore'
import { useCancelSale } from '@/hooks/useCancelSale'
import { useEditSaleAmount } from '@/hooks/useEditSaleAmount'
import type { SaleWithProduct } from '@/types'

const PAYMENT_LABELS: Record<string, string> = {
  pix: 'PIX',
  credit: 'Crédito',
  debit: 'Débito',
  cash: 'Dinheiro',
}

const fmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

interface SalesHistoryTableProps {
  sales: SaleWithProduct[]
  isLoading: boolean
}

export function SalesHistoryTable({ sales, isLoading }: SalesHistoryTableProps) {
  const [confirmSale, setConfirmSale] = useState<SaleWithProduct | null>(null)
  const profile = useAuthStore((s) => s.profile)
  const { mutate: cancelSale, isPending } = useCancelSale()

  // Edição só existe para dinheiro: pix e cartão têm comprovante do outro
  // lado, e mudar o valor aqui faria o sistema divergir do extrato.
  const [editSale, setEditSale] = useState<SaleWithProduct | null>(null)
  const [novoValor, setNovoValor] = useState('')
  const { mutate: editarValor, isPending: editando } = useEditSaleAmount()

  function abrirEdicao(sale: SaleWithProduct) {
    setEditSale(sale)
    setNovoValor(sale.amount.toFixed(2).replace('.', ','))
  }

  function handleConfirmEdit() {
    if (!editSale) return
    const valor = Number(novoValor.replace(',', '.'))
    editarValor(
      { sale: editSale, newAmount: valor },
      { onSuccess: () => setEditSale(null) },
    )
  }

  function handleConfirm() {
    if (!confirmSale || !profile) return
    cancelSale(
      { sale: confirmSale, cancelledBy: profile.id },
      { onSettled: () => setConfirmSale(null) }
    )
  }

  if (isLoading) {
    return (
      <div className="rounded-xl border border-pdv-borda overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-pdv-borda bg-pdv-painel">
              <TableHead>Data/Hora</TableHead>
              <TableHead>Produto</TableHead>
              <TableHead>Peso</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Pagamento</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Ações</TableHead>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 3 }).map((_, i) => (
              <tr key={i} className="border-b border-pdv-borda">
                {Array.from({ length: 7 }).map((_, j) => (
                  <td key={j} className="px-4 py-3">
                    <Skeleton className="h-4 w-full" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  if (sales.length === 0) {
    return (
      <div className="rounded-xl border border-pdv-borda bg-pdv-painel p-12 text-center">
        <p className="text-pdv-suave text-sm">Nenhuma venda encontrada com os filtros selecionados.</p>
      </div>
    )
  }

  return (
    <>
      <div className="rounded-xl border border-pdv-borda overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-pdv-borda bg-pdv-painel">
              <TableHead>Data/Hora</TableHead>
              <TableHead>Produto</TableHead>
              <TableHead>Peso</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Pagamento</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Ações</TableHead>
            </tr>
          </thead>
          <tbody>
            {sales.map((sale) => {
              const isCancelled = (sale.status ?? 'COMPLETED') === 'CANCELLED'
              const isUnitSale = sale.products?.product_type === 'unit' || sale.weight_grams === 0
              return (
                <tr
                  key={sale.id}
                  className={`border-b border-pdv-borda last:border-0 ${isCancelled ? 'opacity-50' : ''}`}
                >
                  <td className="px-4 py-3 text-pdv-suave whitespace-nowrap">
                    {format(new Date(sale.created_at), 'dd/MM/yy HH:mm', { locale: ptBR })}
                  </td>
                  <td className="px-4 py-3 text-white">
                    {sale.products?.name ?? '—'}
                    {sale.quantity && sale.quantity > 1 && (
                      <span className="ml-1 text-xs text-pdv-suave">×{sale.quantity}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-pdv-suave">
                    {isUnitSale ? '—' : `${sale.weight_grams}g`}
                  </td>
                  <td className="px-4 py-3 text-white">
                    <span className={isCancelled ? 'line-through' : ''}>
                      {fmt.format(sale.amount)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-pdv-suave">
                    {PAYMENT_LABELS[sale.payment_method] ?? sale.payment_method}
                  </td>
                  <td className="px-4 py-3">
                    {isCancelled ? (
                      <Badge variant="outline" className="text-pdv-suave border-pdv-borda text-xs">
                        Cancelada
                      </Badge>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    {!isCancelled && (
                      <div className="flex items-center gap-3">
                        {sale.payment_method === 'cash' && (
                          <button
                            onClick={() => abrirEdicao(sale)}
                            className="text-xs text-pdv-suave hover:text-white transition-colors"
                          >
                            Editar
                          </button>
                        )}
                        <button
                          onClick={() => setConfirmSale(sale)}
                          className="text-xs text-red-400/70 hover:text-red-400 transition-colors"
                        >
                          Cancelar
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <Dialog open={!!editSale} onOpenChange={(open) => { if (!open) setEditSale(null) }}>
        <DialogContent className="bg-pdv-painel border-pdv-borda text-white max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-white">Editar valor</DialogTitle>
          </DialogHeader>
          {editSale && (
            <div className="space-y-3 py-1">
              <div className="rounded-lg bg-pdv-fundo border border-pdv-borda p-3 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-pdv-suave">Valor atual</span>
                  <span className="text-white font-medium">{fmt.format(editSale.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-pdv-suave">Produto</span>
                  <span className="text-white">{editSale.products?.name ?? '—'}</span>
                </div>
              </div>
              <label className="block space-y-1">
                <span className="text-sm text-pdv-suave">Novo valor (R$)</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={novoValor}
                  onChange={(e) => setNovoValor(e.target.value)}
                  autoFocus
                  className="w-full h-11 rounded-lg bg-pdv-fundo border border-pdv-borda px-3 text-white text-lg tabular-nums focus:outline-none focus:border-pdv-suave"
                />
              </label>
              <p className="text-xs text-pdv-suave">
                O total do turno se ajusta sozinho.
              </p>
            </div>
          )}
          <DialogFooter className="gap-2">
            <DialogClose asChild>
              <button className="px-4 py-2 text-sm text-pdv-suave hover:text-white rounded-lg hover:bg-pdv-borda transition-colors">
                Voltar
              </button>
            </DialogClose>
            <button
              onClick={handleConfirmEdit}
              disabled={editando || !novoValor.trim()}
              className="px-4 py-2 text-sm bg-pdv-borda text-white hover:bg-[#3d1d6b] rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {editando ? 'Salvando...' : 'Salvar valor'}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirmSale} onOpenChange={(open) => { if (!open) setConfirmSale(null) }}>
        <DialogContent className="bg-pdv-painel border-pdv-borda text-white max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-white">Cancelar venda</DialogTitle>
          </DialogHeader>
          {confirmSale && (
            <div className="space-y-3 py-1">
              <p className="text-sm text-pdv-suave">
                Tem certeza que deseja cancelar esta venda?
              </p>
              <div className="rounded-lg bg-pdv-fundo border border-pdv-borda p-3 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-pdv-suave">Valor</span>
                  <span className="text-white font-medium">{fmt.format(confirmSale.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-pdv-suave">Pagamento</span>
                  <span className="text-white">{PAYMENT_LABELS[confirmSale.payment_method]}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-pdv-suave">Produto</span>
                  <span className="text-white">{confirmSale.products?.name ?? '—'}</span>
                </div>
                {confirmSale.weight_grams > 0 && (
                  <div className="flex justify-between">
                    <span className="text-pdv-suave">Peso</span>
                    <span className="text-white">{confirmSale.weight_grams}g</span>
                  </div>
                )}
              </div>
              <p className="text-xs text-red-400/80">Esta ação não pode ser desfeita.</p>
            </div>
          )}
          <DialogFooter className="gap-2">
            <DialogClose asChild>
              <button className="px-4 py-2 text-sm text-pdv-suave hover:text-white rounded-lg hover:bg-pdv-borda transition-colors">
                Voltar
              </button>
            </DialogClose>
            <button
              onClick={handleConfirm}
              disabled={isPending}
              className="px-4 py-2 text-sm bg-red-900/40 text-red-400 hover:bg-red-900/60 hover:text-red-300 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isPending ? 'Cancelando...' : 'Confirmar cancelamento'}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function TableHead({ children }: { children: React.ReactNode }) {
  return (
    <th className="px-4 py-3 text-left text-xs font-medium text-pdv-suave uppercase tracking-wider">
      {children}
    </th>
  )
}
