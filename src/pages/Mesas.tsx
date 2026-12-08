// Mesas no caixa (/mesas): o que o garçom lançou, por mesa, com a comanda para
// reimprimir e o pedido para cancelar. A conta fecha pelo celular do garçom.
import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Ban, ChefHat, Clock, Printer, Smartphone, UtensilsCrossed } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useGarcomEnabled } from '@/hooks/useFinanceEnabled'
import { useLocationData } from '@/hooks/useLocationData'
import { useMesaPedidos } from '@/hooks/useMesaPedidos'
import { imprimirComanda } from '@/lib/comanda'
import { brl } from '@/lib/cardapio'
import { descreverItemDelivery } from '@/lib/delivery'
import { contasPorMesa, minutosDesde, rotuloMesa, type PedidoMesa } from '@/lib/mesas'

export default function Mesas() {
  const ligado = useGarcomEnabled()
  const { data: loja } = useLocationData()
  const { data: pedidos = [], isLoading } = useMesaPedidos()
  const qc = useQueryClient()
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])

  const contas = useMemo(() => [...contasPorMesa(pedidos).values()], [pedidos])
  if (ligado === false) return <Navigate to="/pos" replace />
  const nome = loja?.brand_name ?? loja?.name ?? ''

  async function cancelar(p: PedidoMesa) {
    const { error } = await supabase.from('mesa_pedidos').update({ cancelado: true }).eq('id', p.id)
    if (error) return toast.error('Não consegui cancelar. Confira a internet.')
    toast.success(`Pedido #${p.numero} cancelado`)
    qc.invalidateQueries({ queryKey: ['mesa-pedidos'] })
  }

  const total = contas.reduce((s, c) => s + c.total, 0)

  return (
    <div className="space-y-6 p-4 text-white md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <UtensilsCrossed className="h-6 w-6" /> Mesas
          </h1>
          <p className="text-sm text-pdv-suave">
            Pedido do garçom chega aqui com bip e sai na impressora. A conta fecha no celular do garçom.
          </p>
        </div>
        <a
          href="/garcom"
          target="_blank"
          className="flex items-center gap-2 rounded-lg bg-pdv-acento px-3 py-2 text-sm font-semibold hover:bg-pdv-acento2"
        >
          <Smartphone className="h-4 w-4" /> Abrir tela do garçom
        </a>
      </header>

      {isLoading ? (
        <p className="text-pdv-suave">Carregando…</p>
      ) : contas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-pdv-borda p-10 text-center text-pdv-suave">
          Nenhuma mesa aberta agora.
        </div>
      ) : (
        <>
          <p className="text-sm text-pdv-suave">
            {contas.length} {contas.length === 1 ? 'mesa aberta' : 'mesas abertas'} · {brl(total)} em aberto
          </p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {contas.map((c) => (
              <section key={c.mesa} className="rounded-2xl border border-pdv-borda bg-pdv-painel p-4">
                <div className="mb-3 flex items-baseline justify-between">
                  <h2 className="text-xl font-bold">{rotuloMesa(c.mesa)}</h2>
                  <span className="text-xl font-bold text-[#c9a8f5]">{brl(c.total)}</span>
                </div>
                <p className="-mt-2 mb-3 flex items-center gap-1 text-xs text-pdv-suave">
                  <Clock className="h-3 w-3" /> aberta há {minutosDesde(c.desde, agora)} min
                </p>
                <div className="space-y-3">
                  {c.pedidos.map((p) => (
                    <div key={p.id} className={`rounded-xl bg-pdv-fundo p-3 ${p.cancelado ? 'opacity-40' : ''}`}>
                      <div className="mb-1.5 flex items-center justify-between text-xs text-pdv-suave">
                        <span>
                          #{p.numero} · {new Date(p.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          {p.garcom && ` · ${p.garcom}`}
                        </span>
                        {p.cancelado ? (
                          <span className="text-red-400">cancelado</span>
                        ) : p.impresso ? (
                          <span className="flex items-center gap-1 text-emerald-400">
                            <ChefHat className="h-3.5 w-3.5" /> impresso
                          </span>
                        ) : (
                          <span className="text-amber-400">não impresso</span>
                        )}
                      </div>
                      <ul className="space-y-0.5 text-sm">
                        {p.itens.map((i, k) => (
                          <li key={k} className="flex justify-between gap-2">
                            <span>
                              {i.qtd}x {descreverItemDelivery(i)}
                            </span>
                            <span className="shrink-0 text-[#c9a8f5]">{brl(i.qtd * i.preco)}</span>
                          </li>
                        ))}
                      </ul>
                      {!p.cancelado && (
                        <div className="mt-2 flex gap-2">
                          <button
                            onClick={() => imprimirComanda(p, nome, p.impresso)}
                            className="flex items-center gap-1.5 rounded-lg bg-pdv-borda px-2.5 py-1.5 text-xs font-semibold hover:bg-[#3d1f6a]"
                          >
                            <Printer className="h-3.5 w-3.5" /> {p.impresso ? 'Reimprimir' : 'Imprimir'}
                          </button>
                          <button
                            onClick={() => cancelar(p)}
                            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-950/40"
                          >
                            <Ban className="h-3.5 w-3.5" /> Cancelar
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
