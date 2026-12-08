import { useState } from 'react'
import { PlayCircle } from 'lucide-react'
import { useShiftStore } from '@/stores/shiftStore'
import { useAuthStore } from '@/stores/authStore'
import { useLocationData } from '@/hooks/useLocationData'

export function ShiftOpenScreen() {
  const openShift = useShiftStore((s) => s.openShift)
  const isLoading = useShiftStore((s) => s.isLoading)
  const error = useShiftStore((s) => s.error)
  const profile = useAuthStore((s) => s.profile)
  // Loja de um operador (Power Mix): o dono quer saber quem abriu em cada dia.
  const location = useLocationData().data
  const singleOperator = location?.single_operator ?? false
  const askName = singleOperator && (location?.ask_operator_name ?? true)
  const [name, setName] = useState('')

  async function handleOpen() {
    if (!profile) return
    if (askName && !name.trim()) return
    // Turno com nome é o que mantém o turno único; sem perguntar, vale um nome fixo.
    await openShift(profile.location_id, profile.id, askName ? name.trim() : singleOperator ? 'Caixa' : undefined)
  }

  return (
    <div className="flex flex-col items-center justify-center h-full gap-6 text-center p-8">
      <div className="w-20 h-20 rounded-full bg-pdv-painel border-2 border-pdv-acento flex items-center justify-center">
        <PlayCircle className="w-10 h-10 text-[#7c3aed]" />
      </div>

      <div>
        <h2 className="text-2xl font-bold text-white mb-2">Nenhum turno ativo</h2>
        <p className="text-pdv-suave">Abra o turno para começar a registrar vendas.</p>
      </div>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      {askName && (
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleOpen()}
          placeholder="Seu nome"
          maxLength={60}
          autoFocus
          aria-label="Seu nome"
          className="w-full max-w-xs bg-pdv-fundo border border-pdv-borda rounded-xl px-4 py-3 text-white text-lg text-center focus:outline-none focus:ring-2 focus:ring-pdv-acento"
        />
      )}

      <button
        onClick={handleOpen}
        disabled={isLoading || (askName && !name.trim())}
        className="px-8 py-3 bg-pdv-acento hover:bg-[#5d2aa8] disabled:opacity-50 text-white font-semibold rounded-xl transition-colors text-lg"
      >
        {isLoading ? 'Abrindo...' : 'Abrir Turno'}
      </button>
    </div>
  )
}
