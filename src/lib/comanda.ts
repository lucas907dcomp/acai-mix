import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { imprimirConta } from '@/lib/imprimirConta'
import { comandaDoPedido, rotuloMesa, type PedidoMesa } from '@/lib/mesas'

/** Imprime e marca impresso. Quem marca primeiro imprime: dois PCs não duplicam a comanda. */
export async function imprimirComanda(p: PedidoMesa, loja: string, reimpressao = false) {
  if (!reimpressao) {
    const { data } = await supabase
      .from('mesa_pedidos')
      .update({ impresso: true })
      .eq('id', p.id)
      .eq('impresso', false)
      .select('id')
    if (!data?.length) return
  }
  try {
    await imprimirConta(comandaDoPedido(p, loja))
  } catch {
    // Impressora fora ou sem permissão (a 1ª vez o Chrome pede um clique): volta para pendente.
    if (!reimpressao) await supabase.from('mesa_pedidos').update({ impresso: false }).eq('id', p.id)
    toast.error(`${rotuloMesa(p.mesa)}: comanda #${p.numero} não imprimiu`, {
      duration: Infinity,
      action: { label: 'Imprimir', onClick: () => imprimirComanda(p, loja) },
    })
  }
}

