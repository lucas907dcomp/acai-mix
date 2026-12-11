import { useEffect, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { useShiftStore } from '@/stores/shiftStore'
import { COLUNAS_MESA, type PedidoMesa } from '@/lib/mesas'

/** Pedidos de mesa ainda abertos da loja, ao vivo (garçom e caixa veem o mesmo). */
export function useMesaPedidos(aoChegar?: (p: PedidoMesa) => void) {
  const locationId = useAuthStore((s) => s.profile?.location_id)
  const qc = useQueryClient()
  const chegou = useRef(aoChegar)
  useEffect(() => {
    chegou.current = aoChegar
  })

  useEffect(() => {
    if (!locationId) return
    const canal = supabase
      .channel(`mesas-${locationId}-${Math.random().toString(36).slice(2)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'mesa_pedidos', filter: `location_id=eq.${locationId}` },
        (msg) => {
          if (msg.eventType === 'INSERT') chegou.current?.(msg.new as PedidoMesa)
          qc.invalidateQueries({ queryKey: ['mesa-pedidos', locationId] })
          // Mesa fechada vira venda: caixa mostra na hora, sem esperar o polling de 60 s.
          if ((msg.new as { fechado_em?: string | null })?.fechado_em) {
            qc.invalidateQueries({ queryKey: ['shift-sales'] })
            if (useShiftStore.getState().activeShift) useShiftStore.getState().loadActiveShift(locationId)
          }
        }
      )
      .subscribe()
    return () => {
      supabase.removeChannel(canal)
    }
  }, [locationId, qc])

  return useQuery<PedidoMesa[]>({
    queryKey: ['mesa-pedidos', locationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('mesa_pedidos')
        .select(COLUNAS_MESA)
        .eq('location_id', locationId!)
        .is('fechado_em', null)
        .order('numero')
      if (error) throw error
      return data as unknown as PedidoMesa[]
    },
    enabled: !!locationId,
    // Rede de segurança se o realtime cair.
    refetchInterval: 20_000,
  })
}
