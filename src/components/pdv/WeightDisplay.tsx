import { useScaleStore } from '@/stores/scaleStore'
import { ManualWeightInput } from './ManualWeightInput'
import type { ManualInputProvider } from '@/providers/scale/ManualInputProvider'

function formatWeight(grams: number): string {
  if (grams >= 1000) return (grams / 1000).toFixed(3) + ' kg'
  return grams + ' g'
}

/** `grande`: número enorme em Fraunces (caixa da Pepi). */
export function WeightDisplay({ grande = false }: { grande?: boolean }) {
  const weight = useScaleStore((s) => s.currentWeightGrams)
  const providerType = useScaleStore((s) => s.providerType)
  const provider = useScaleStore((s) => s.provider)
  const manualOverride = useScaleStore((s) => s.manualOverride)

  if (providerType === 'manual') {
    return <ManualWeightInput provider={provider as ManualInputProvider} />
  }

  // Lançamento manual pontual: mesma tela de digitar valor, mas a balança
  // segue conectada e lendo por trás. Sem provider — não há o que empurrar.
  if (manualOverride) {
    return <ManualWeightInput />
  }

  return (
    <div
      className="flex items-baseline gap-2 transition-all duration-150"
      aria-live="polite"
      aria-label={weight !== null ? `Peso: ${formatWeight(weight)}` : 'Aguardando peso'}
    >
      <span
        className={`${grande ? 'font-fraunces text-[clamp(64px,6.5vw,112px)] font-extrabold leading-[.85]' : 'text-6xl font-bold'} tabular-nums transition-colors duration-150 ${
          weight && weight > 0 ? 'text-[#10b981]' : 'text-pdv-borda2'
        }`}
      >
        {weight !== null ? formatWeight(weight) : '— g'}
      </span>
      {provider?.singleShot && (
        <span className="text-xs text-pdv-suave">
          {weight ? 'último peso da balança · Esc zera' : 'aperte P na balança para enviar o peso'}
        </span>
      )}
    </div>
  )
}
