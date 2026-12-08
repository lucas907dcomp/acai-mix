import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useCombinedOrderStore } from '@/stores/combinedOrderStore'

interface Props {
  open: boolean
  onClose: () => void
}

export function CreateCombinedOrderDialog({ open, onClose }: Props) {
  const [name, setName] = useState('')
  const createOrder = useCombinedOrderStore((s) => s.createOrder)
  const activateOrder = useCombinedOrderStore((s) => s.activateOrder)

  function handleClose() {
    setName('')
    onClose()
  }

  function handleCreate() {
    const trimmed = name.trim()
    if (!trimmed) return
    createOrder(trimmed)
    const newOrder = useCombinedOrderStore.getState().orders.at(-1)
    setName('')
    onClose()
    // setTimeout garante que o keyup do Enter não vaza para o botão âmbar
    if (newOrder) setTimeout(() => activateOrder(newOrder.id), 0)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') handleCreate()
    if (e.key === 'Escape') handleClose()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleClose() }}>
      <DialogContent className="bg-pdv-painel border-pdv-borda text-white max-w-sm w-full">
        <DialogHeader>
          <DialogTitle className="text-white">Novo pedido conjunto</DialogTitle>
          <p className="text-pdv-suave text-sm">Dê um nome para identificar este pedido.</p>
        </DialogHeader>

        <input
          autoFocus
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ex: Família Silva, Mesa 3..."
          maxLength={40}
          className="w-full px-3 py-3 rounded-xl bg-pdv-fundo border border-pdv-borda text-white placeholder-pdv-borda2 focus:outline-none focus:ring-2 focus:ring-amber-500 text-base"
        />

        <div className="flex gap-2">
          <button
            onClick={handleClose}
            className="flex-1 py-3 rounded-xl border border-pdv-borda text-pdv-suave text-sm hover:bg-pdv-borda hover:text-white transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleCreate}
            disabled={!name.trim()}
            className="flex-1 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors"
          >
            Criar Pedido
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
