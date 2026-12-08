import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { COLUNAS_CARDAPIO, type ItemCardapio } from '@/lib/cardapio'

/** Cardápio ativo da loja logada (garçom e PDV de lanchonete). */
export function useCardapio() {
  const locationId = useAuthStore((s) => s.profile?.location_id)
  return useQuery<ItemCardapio[]>({
    queryKey: ['garcom-cardapio', locationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('delivery_menu')
        .select(COLUNAS_CARDAPIO)
        .eq('location_id', locationId!)
        .eq('ativo', true)
        .order('ordem')
      if (error) throw error
      return data as unknown as ItemCardapio[]
    },
    enabled: !!locationId,
    staleTime: 5 * 60_000,
  })
}
