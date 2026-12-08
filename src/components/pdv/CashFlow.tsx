import { useSaleStore, formatCurrency } from '@/stores/saleStore'
import { getQuickValues } from '@/lib/quickValues'

export function CashFlow() {
  const amount = useSaleStore((s) => s.amount)
  const paymentMethod = useSaleStore((s) => s.paymentMethod)
  const secondMethod = useSaleStore((s) => s.secondMethod)
  const secondAmount = useSaleStore((s) => s.secondAmount)
  const amountReceived = useSaleStore((s) => s.amountReceived)
  const change = useSaleStore((s) => s.change)
  const setAmountReceived = useSaleStore((s) => s.setAmountReceived)

  if (amount === null || paymentMethod !== 'cash') return null

  // In split mode with first=cash, collect only the first portion
  const cashPortion =
    secondMethod !== null && secondAmount !== null ? amount - secondAmount : amount

  if (cashPortion <= 0) return null

  const quickValues = getQuickValues(cashPortion)
  const isInsufficient = amountReceived !== null && amountReceived < cashPortion

  return (
    <div className="rounded-xl bg-pdv-painel border border-pdv-borda p-4 space-y-4">
      <p className="text-sm font-medium text-pdv-suave">
        Valor recebido em dinheiro
        {secondMethod !== null && (
          <span className="ml-1 text-xs">
            (parcela: {formatCurrency(cashPortion)})
          </span>
        )}
      </p>

      <div className="flex flex-wrap gap-2">
        {quickValues.map((v) => (
          <button
            key={v}
            onClick={() => setAmountReceived(v)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
              amountReceived === v
                ? 'bg-[#10b981]/10 border-[#10b981] text-[#10b981]'
                : 'bg-pdv-fundo border-pdv-borda text-pdv-suave hover:border-pdv-acento hover:text-white'
            }`}
          >
            {formatCurrency(v)}
          </button>
        ))}
      </div>

      <div>
        <label htmlFor="amount-received" className="sr-only">
          Valor recebido
        </label>
        <input
          id="amount-received"
          type="number"
          inputMode="decimal"
          step="0.01"
          min={cashPortion}
          value={amountReceived ?? ''}
          onChange={(e) => {
            if (e.target.value === '') { setAmountReceived(null); return }
            const val = parseFloat(e.target.value)
            if (!isNaN(val) && val >= 0) setAmountReceived(val)
          }}
          placeholder={`Mín. ${formatCurrency(cashPortion)}`}
          className={`w-full px-3 py-2 rounded-lg bg-pdv-fundo border text-white placeholder-pdv-borda2 focus:outline-none focus:ring-2 focus:ring-pdv-acento text-lg ${
            isInsufficient ? 'border-red-500' : 'border-pdv-borda'
          }`}
        />
        {isInsufficient && (
          <p className="text-red-400 text-xs mt-1">
            Valor insuficiente. Mínimo: {formatCurrency(cashPortion)}
          </p>
        )}
      </div>

      {change !== null && change >= 0 && (
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-pdv-suave">Troco</span>
          <span className="text-4xl font-bold text-[#10b981]">{formatCurrency(change)}</span>
        </div>
      )}
    </div>
  )
}
