import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'

export interface LocationData {
  id: string
  name: string
  address: string | null
  brand_name: string | null
  single_operator: boolean
  ask_operator_name: boolean
  logo_url: string | null
  pdv_tema: string | null
  delivery_cor: string | null
}

export function useLocationData() {
  const locationId = useAuthStore((s) => s.profile?.location_id)

  return useQuery<LocationData>({
    queryKey: ['location', locationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('locations')
        .select('id, name, address, brand_name, single_operator, ask_operator_name, logo_url, pdv_tema, delivery_cor')
        .eq('id', locationId!)
        .single()
      if (error) throw error
      return { id: data.id, name: data.name, address: data.address, brand_name: data.brand_name, single_operator: data.single_operator, ask_operator_name: data.ask_operator_name, logo_url: data.logo_url, pdv_tema: data.pdv_tema, delivery_cor: data.delivery_cor }
    },
    enabled: !!locationId,
    staleTime: 10 * 60_000,
  })
}
