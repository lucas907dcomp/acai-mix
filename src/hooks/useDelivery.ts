import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { useLocationData } from '@/hooks/useLocationData'
import { imprimirConta } from '@/lib/imprimirConta'
import { PROXIMO, contaDoDelivery, type PedidoDelivery, type StatusDelivery } from '@/lib/delivery'
import { textos } from '@/content/delivery'

/** Bip curto sem arquivo de áudio. O navegador só toca depois do 1º clique na página. */
function bip() {
  try {
    const ctx = new AudioContext()
    for (const [inicio, freq] of [[0, 880], [0.25, 1175]] as const) {
      const osc = ctx.createOscillator()
      osc.frequency.value = freq
      osc.connect(ctx.destination)
      osc.start(ctx.currentTime + inicio)
      osc.stop(ctx.currentTime + inicio + 0.18)
    }
  } catch {
    /* sem áudio: o toast ainda avisa */
  }
}

/** Pedidos de delivery ao vivo (24 h + os em aberto), com bip no pedido novo. */
function usePedidos(locationId: string | undefined) {
  const qc = useQueryClient()

  useEffect(() => {
    if (!locationId) return
    const canal = supabase
      .channel(`delivery-${locationId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'delivery_orders', filter: `location_id=eq.${locationId}` },
        (msg) => {
          if (msg.eventType === 'INSERT') {
            bip()
            toast.success(textos.novoPedido((msg.new as PedidoDelivery).numero))
          }
          qc.invalidateQueries({ queryKey: ['delivery-orders', locationId] })
        }
      )
      .subscribe()
    return () => {
      supabase.removeChannel(canal)
    }
  }, [locationId, qc])

  return useQuery<PedidoDelivery[]>({
    queryKey: ['delivery-orders', locationId],
    queryFn: async () => {
      const desde = new Date(Date.now() - 24 * 3600_000).toISOString()
      const { data, error } = await supabase
        .from('delivery_orders')
        .select('id, numero, cliente_nome, cliente_telefone, endereco, itens, total, pagamento, troco_para, observacao, status, created_at')
        .eq('location_id', locationId!)
        .or(`created_at.gte.${desde},status.in.(novo,preparo,aguardando,saiu)`)
        .order('numero', { ascending: true })
      if (error) throw error
      return data as unknown as PedidoDelivery[]
    },
    enabled: !!locationId,
    // Rede de segurança se o realtime cair.
    refetchInterval: 30_000,
  })
}

/** Pedidos + ações (avançar fase, imprimir): mesma regra na tela Delivery e no caixa. */
export function useDelivery() {
  const locationId = useAuthStore((s) => s.profile?.location_id)
  const { data: loja } = useLocationData()
  const consulta = usePedidos(locationId)
  const qc = useQueryClient()

  const mudar = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: StatusDelivery }) => {
      const { error } = await supabase.from('delivery_orders').update({ status }).eq('id', id)
      if (error) throw error
      // Aviso no WhatsApp do cliente; falhar aqui não desfaz a mudança de fase.
      supabase.functions.invoke('delivery-agente', { body: { avisar: id } }).catch(() => {})
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['delivery-orders', locationId] }),
    onError: () => toast.error('Não consegui atualizar o pedido. Confira a internet.'),
  })

  const nomeLoja = loja?.brand_name ?? loja?.name ?? ''
  const imprimir = (p: PedidoDelivery) =>
    imprimirConta(contaDoDelivery(p, nomeLoja)).catch(() => toast.error('Impressora não respondeu. Ligada e pareada?'))

  function avancar(p: PedidoDelivery) {
    const proximo = PROXIMO[p.status]
    if (!proximo) return
    mudar.mutate({ id: p.id, status: proximo })
    if (p.status === 'novo') imprimir(p)
  }

  return {
    pedidos: consulta.data ?? [],
    isLoading: consulta.isLoading,
    ocupado: mudar.isPending,
    avancar,
    imprimir,
    cancelar: (p: PedidoDelivery) => mudar.mutate({ id: p.id, status: 'cancelado' }),
  }
}
