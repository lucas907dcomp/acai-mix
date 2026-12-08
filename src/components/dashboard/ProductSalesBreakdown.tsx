import { Package } from 'lucide-react'
import { useProductSalesSummary } from '@/hooks/useProductSalesSummary'
import { useCasquinhaPrice } from '@/hooks/useCasquinhaPrice'
import { Skeleton } from '@/components/ui/skeleton'
import type { DatePeriod } from '@/types/dashboard'

const fmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

interface Props {
  period: DatePeriod
}

export function ProductSalesBreakdown({ period }: Props) {
  const { data, isLoading, error } = useProductSalesSummary(period)
  // Era CASQUINHA_PRICE fixo, o que subfaturava a casquinha pela metade em
  // qualquer loja que não cobre R$ 1,00.
  const casquinhaPrice = useCasquinhaPrice()

  const totalAmount = (data ?? []).reduce((s, r) => s + r.total_amount, 0)
  const totalCasquinha = (data ?? []).reduce((s, r) => s + r.casquinha_count, 0)

  if (isLoading) {
    return (
      <div className="rounded-xl border border-pdv-borda bg-pdv-painel p-4 space-y-3">
        <p className="text-sm font-medium text-pdv-suave flex items-center gap-2">
          <Package className="w-4 h-4" />
          Vendas por produto
        </p>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-full bg-pdv-borda" />
        ))}
      </div>
    )
  }

  if (error || !data || data.length === 0) {
    return (
      <div className="rounded-xl border border-pdv-borda bg-pdv-painel p-4">
        <p className="text-sm font-medium text-pdv-suave flex items-center gap-2 mb-2">
          <Package className="w-4 h-4" />
          Vendas por produto
        </p>
        <p className="text-xs text-pdv-borda2 italic">Nenhuma venda no período selecionado.</p>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-pdv-borda bg-pdv-painel overflow-hidden">
      <div className="px-4 py-3 border-b border-pdv-borda">
        <p className="text-sm font-medium text-pdv-suave flex items-center gap-2">
          <Package className="w-4 h-4" />
          Vendas por produto
        </p>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-pdv-borda">
            <Th>Produto</Th>
            <Th right>Qtd</Th>
            <Th right>Receita</Th>
            <Th right>% Total</Th>
          </tr>
        </thead>
        <tbody>
          {data.map((row) => {
            const pct = totalAmount > 0 ? (row.total_amount / totalAmount) * 100 : 0
            return (
              <tr key={row.product_id} className="border-b border-pdv-borda last:border-0">
                <td className="px-4 py-3">
                  <span className="text-white">{row.product_name}</span>
                  <span className="ml-1.5 text-[10px] text-pdv-borda2">
                    {row.product_type === 'weight' ? 'por peso' : 'unidade'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right text-pdv-suave">{row.total_quantity}</td>
                <td className="px-4 py-3 text-right text-white font-medium">{fmt.format(row.total_amount)}</td>
                <td className="px-4 py-3 text-right text-pdv-suave">{pct.toFixed(1)}%</td>
              </tr>
            )
          })}

          {totalCasquinha > 0 && (
            <tr className="border-t border-pdv-borda bg-pdv-fundo">
              <td className="px-4 py-3 text-pdv-suave italic text-xs">+ Casquinha (add-on)</td>
              <td className="px-4 py-3 text-right text-pdv-suave text-xs">{totalCasquinha}</td>
              <td className="px-4 py-3 text-right text-[#10b981] font-medium text-xs">
                {fmt.format(totalCasquinha * casquinhaPrice)}
              </td>
              <td className="px-4 py-3 text-right text-pdv-suave text-xs">—</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

function Th({ children, right }: { children: React.ReactNode; right?: boolean }) {
  return (
    <th
      className={`px-4 py-2 text-xs font-medium text-pdv-suave uppercase tracking-wider ${right ? 'text-right' : 'text-left'}`}
    >
      {children}
    </th>
  )
}
