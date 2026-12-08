import { ShiftSalesContent } from './ShiftSalesTable'
import { UnitProductsGrid } from './UnitProductsGrid'

export function RightPanel() {
  return (
    <div className="flex flex-col h-full rounded-xl bg-pdv-painel border border-pdv-borda overflow-hidden min-h-0">
      {/* Topo: Produtos Avulsos — altura natural, limitada a 45% do painel (60% com abas de categoria) */}
      <div className="shrink-0 border-b border-pdv-borda p-3 overflow-y-auto max-h-[45%] has-[[data-categorias]]:max-h-[60%]">
        <UnitProductsGrid />
      </div>

      {/* Base: Vendas do turno — ocupa o restante */}
      <div className="flex flex-col flex-1 min-h-0">
        <div className="px-4 py-2.5 border-b border-pdv-borda shrink-0">
          <h3 className="text-sm font-semibold text-white">Vendas do turno</h3>
        </div>
        <ShiftSalesContent />
      </div>
    </div>
  )
}
