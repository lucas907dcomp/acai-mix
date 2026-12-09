import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { queryClient } from '@/lib/queryClient'
import type { Json } from '@/types/supabase'
import { useShiftStore } from '@/stores/shiftStore'
import { useSyncStore } from '@/stores/syncStore'
import { formatCurrency } from '@/stores/saleStore'
import type { Sale } from '@/types'

const totais = (sale: Sale) =>
  sale.payment_split
    ? useShiftStore.getState().updateTotalsFromSplit(sale.amount, sale.payment_split)
    : useShiftStore.getState().updateTotals(sale.amount, sale.payment_method)

/** Grava a venda; sem internet, guarda para sincronizar (mesma regra do PDV). Devolve se a venda ficou registrada. */
export async function salvarVenda(sale: Sale): Promise<boolean> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { status: _s, cancelled_at: _ca, cancelled_by: _cb, payment_split: _ps, ...resto } = sale
  try {
    const { error } = await supabase.from('sales').insert({ ...resto, payment_split: sale.payment_split as unknown as Json | null })
    if (error) throw error
    totais(sale)
    queryClient.invalidateQueries({ queryKey: ['shift-sales'] })
    toast.success(`Venda confirmada! ${formatCurrency(sale.amount)}`)
    return true
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : typeof err === 'object' && err !== null && 'message' in err
          ? String((err as { message: unknown }).message)
          : 'Erro desconhecido'
    // Supabase re-lança TypeError de rede como PostgrestError: checar a mensagem também.
    if (!navigator.onLine || err instanceof TypeError || /failed to fetch|network error|fetch error/i.test(msg)) {
      await useSyncStore.getState().addPending({ ...sale, created_offline: true })
      totais(sale)
      toast.error('Sem conexão. Venda salva offline.')
      return true
    }
    toast.error(`Erro ao confirmar venda: ${msg}`)
    return false
  }
}
