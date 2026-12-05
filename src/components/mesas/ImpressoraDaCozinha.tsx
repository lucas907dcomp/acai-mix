// Fica ligado no caixa (dentro do AppLayout) em loja com garçom: pedido de
// mesa que chega bipa e sai na impressora como comanda da cozinha, em
// qualquer tela do PDV.
import { useCallback } from 'react'
import { toast } from 'sonner'
import { imprimirComanda } from '@/lib/comanda'
import { rotuloMesa, type PedidoMesa } from '@/lib/mesas'
import { useMesaPedidos } from '@/hooks/useMesaPedidos'
import { useLocationData } from '@/hooks/useLocationData'

function bip() {
  try {
    const ctx = new AudioContext()
    for (const [inicio, freq] of [[0, 988], [0.2, 1319], [0.4, 988]] as const) {
      const osc = ctx.createOscillator()
      osc.frequency.value = freq
      osc.connect(ctx.destination)
      osc.start(ctx.currentTime + inicio)
      osc.stop(ctx.currentTime + inicio + 0.15)
    }
  } catch {
    /* sem áudio: o aviso na tela continua */
  }
}

export function ImpressoraDaCozinha() {
  const { data: loja } = useLocationData()
  const nome = loja?.brand_name ?? loja?.name ?? ''
  const aoChegar = useCallback(
    (p: PedidoMesa) => {
      bip()
      toast.success(`${rotuloMesa(p.mesa)}: pedido #${p.numero} chegou`, { duration: 8000 })
      imprimirComanda(p, nome)
    },
    [nome]
  )
  useMesaPedidos(aoChegar)
  return null
}
