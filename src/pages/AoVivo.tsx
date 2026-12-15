import { useQuery } from '@tanstack/react-query'
import { PenLine } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { formatCurrency } from '@/stores/saleStore'
import type { SaleWithProduct } from '@/types'

const METHOD_LABEL: Record<string, string> = { pix: 'PIX', credit: 'Crédito', debit: 'Débito', cash: 'Dinheiro' }

// Mesma lista do "Vendas do turno" do caixa, só leitura, para o dono ver pelo celular.
async function fetchAoVivo(locationId: string) {
  const { data: shift, error: e1 } = await supabase
    .from('shifts')
    .select('id, shift_number, opened_at')
    .eq('status', 'open')
    .eq('location_id', locationId)
    .order('opened_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (e1) throw e1
  if (!shift) return { shift: null, sales: [] as SaleWithProduct[] }
  const { data, error } = await supabase
    .from('sales')
    .select('*, products(name, product_type)')
    .eq('shift_id', shift.id)
    .eq('status', 'COMPLETED')
    .order('created_at', { ascending: false })
    .limit(300)
  if (error) throw error
  return { shift, sales: data as SaleWithProduct[] }
}

export default function AoVivo() {
  const locationId = useAuthStore((s) => s.profile?.location_id)
  const { data, isLoading } = useQuery({
    queryKey: ['ao-vivo', locationId],
    queryFn: () => fetchAoVivo(locationId!),
    enabled: !!locationId,
    refetchInterval: 10_000,
  })
  const sales = data?.sales ?? []
  const total = sales.reduce((s, v) => s + v.amount, 0)

  return (
    <div className="p-4 space-y-3 max-w-2xl mx-auto">
      <h1 className="text-xl font-semibold text-white">Vendas ao vivo</h1>
      {isLoading ? (
        <p className="text-pdv-suave text-sm">Carregando...</p>
      ) : !data?.shift ? (
        <p className="text-pdv-suave text-sm">Nenhum turno aberto nesta loja.</p>
      ) : (
        <div className="rounded-xl bg-pdv-painel border border-pdv-borda overflow-hidden">
          <div className="px-4 py-3 border-b border-pdv-borda flex justify-between text-sm">
            <span className="text-white font-semibold">
              Turno {data.shift.shift_number} · {sales.length} venda{sales.length !== 1 ? 's' : ''}
            </span>
            <span className="text-[#10b981] font-semibold">{formatCurrency(total)}</span>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-pdv-suave text-xs">
                <th className="px-3 py-2 text-left font-medium">Hora</th>
                <th className="px-3 py-2 text-right font-medium">Peso</th>
                <th className="px-3 py-2 text-right font-medium">Valor</th>
                <th className="px-3 py-2 text-left font-medium">Pag.</th>
              </tr>
            </thead>
            <tbody>
              {sales.map((s) => (
                <tr key={s.id} className="border-t border-pdv-fundo">
                  <td className="px-3 py-2 text-pdv-suave tabular-nums">
                    {new Date(s.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="px-3 py-2 text-right text-white tabular-nums">
                    {s.weight_grams}g
                    {s.weight_source === 'manual' && <PenLine className="inline-block w-3 h-3 ml-1 text-yellow-400" aria-label="Peso digitado manualmente" />}
                  </td>
                  <td className="px-3 py-2 text-right text-[#10b981] font-medium tabular-nums">{formatCurrency(s.amount)}</td>
                  <td className="px-3 py-2 text-pdv-suave text-xs">{METHOD_LABEL[s.payment_method] ?? s.payment_method}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
