import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Activity, BarChart2, Bike, Boxes, History, LayoutGrid, LogOut, Menu, Package, Settings, ShoppingCart, UtensilsCrossed, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { useShiftStore } from '@/stores/shiftStore'
import { useSyncStore } from '@/stores/syncStore'
import { useLocationData } from '@/hooks/useLocationData'
import { useConsumptionHidden, useDeliveryEnabled, useFinanceEnabled, useGarcomEnabled } from '@/hooks/useFinanceEnabled'
import { ImpressoraDaCozinha } from '@/components/mesas/ImpressoraDaCozinha'
import { OfflineIndicator } from '@/components/sync/OfflineIndicator'
import { LocationSelector } from '@/components/layout/LocationSelector'
import { cn } from '@/lib/utils'
import { BRAND_KEY } from '@/lib/brand'
import { aplicarTema } from '@/lib/temas'

const ADMIN_LINKS = [
  { to: '/pos', label: 'Caixa (PDV)', icon: ShoppingCart },
  { to: '/dashboard', label: 'Dashboard', icon: BarChart2 },
  { to: '/sales-history', label: 'Histórico', icon: History },
  { to: '/employee-consumption', label: 'Consumo Func.', icon: UtensilsCrossed },
  { to: '/admin/settings', label: 'Configurações', icon: Settings },
]

// EPIC-11 / Story 11.4 — owner ganha "Visão Geral" além dos links de admin
// (opera como admin na loja ativa, mais a visão consolidada multi-loja).
// Dono não usa o Caixa (tela do PC da loja, quebra no celular): vê as vendas em /ao-vivo.
const OWNER_LINKS = [
  { to: '/overview', label: 'Visão Geral', icon: LayoutGrid },
  { to: '/ao-vivo', label: 'Vendas ao vivo', icon: Activity },
  ...ADMIN_LINKS.filter((l) => l.to !== '/pos'),
]

// Só em loja com locations.finance_enabled.
const FINANCE_LINK = { to: '/financeiro', label: 'Estoque / Financeiro', icon: Boxes }

// Só em loja com locations.delivery_enabled; vale para todos os papéis.
const DELIVERY_LINK = { to: '/delivery', label: 'Delivery', icon: Bike }
const MESAS_LINK = { to: '/mesas', label: 'Mesas (garçom)', icon: UtensilsCrossed }

const STAFF_LINKS = [
  { to: '/pos', label: 'Caixa (PDV)', icon: ShoppingCart },
  { to: '/employee-consumption', label: 'Consumo Func.', icon: UtensilsCrossed },
  { to: '/produtos', label: 'Produtos', icon: Package },
]

export function AppLayout() {
  const profile = useAuthStore((s) => s.profile)
  const clearAuth = useAuthStore((s) => s.clearAuth)
  const clearShift = useShiftStore((s) => s.clearShift)
  const stopPolling = useShiftStore((s) => s.stopPolling)
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const syncInitialized = useRef(false)
  const { data: location } = useLocationData()
  const financeEnabled = useFinanceEnabled()
  const deliveryEnabled = useDeliveryEnabled()
  const consumptionHidden = useConsumptionHidden()
  const garcomEnabled = useGarcomEnabled()

  // No <html>: os diálogos abrem fora do layout e também precisam das cores.
  useEffect(() => aplicarTema(location?.pdv_tema), [location?.pdv_tema])

  // A tela de login não sabe de que cliente é o aparelho (mesmo site para
  // todos). Guarda a marca da última loja logada para mostrar lá.
  useEffect(() => {
    if (!location) return
    const brand = location.brand_name ?? location.name
    document.title = brand
    try {
      localStorage.setItem(BRAND_KEY, brand)
    } catch {
      /* sem storage: login mostra o nome genérico */
    }
  }, [location])

  useEffect(() => {
    if (syncInitialized.current) return
    syncInitialized.current = true
    useSyncStore.getState().initListeners()
    useSyncStore.getState().startClockWatch()
  }, [])

  const roleLinks =
    profile?.role === 'owner' ? OWNER_LINKS : profile?.role === 'admin' ? ADMIN_LINKS : STAFF_LINKS
  const comFinanceiro =
    financeEnabled && roleLinks !== STAFF_LINKS
      ? roleLinks.flatMap((l) => (l.to === '/dashboard' ? [l, FINANCE_LINK] : [l]))
      : roleLinks
  const extras = [...(garcomEnabled ? [MESAS_LINK] : []), ...(deliveryEnabled ? [DELIVERY_LINK] : [])]
  const comDelivery = comFinanceiro.flatMap((l) => (l.to === '/pos' ? [l, ...extras] : [l]))
  // Só em loja com locations.employee_consumption_hidden.
  // Loja com garçom (Pepi): menu enxuto, só o que o caixa usa no dia. Configurações vai no rodapé.
  const podeConfigurar = profile?.role === 'owner' || profile?.role === 'admin'
  const links = garcomEnabled
    ? [
        STAFF_LINKS[0],
        MESAS_LINK,
        ...(deliveryEnabled ? [DELIVERY_LINK] : []),
        // Histórico é tela de admin (a rota barra o staff).
        ...(podeConfigurar ? [{ to: '/sales-history', label: 'Histórico', icon: History }] : []),
      ]
    : consumptionHidden
      ? comDelivery.filter((l) => l.to !== '/employee-consumption')
      : comDelivery

  async function handleLogout() {
    await supabase.auth.signOut()
    stopPolling()
    clearShift()
    clearAuth()
    navigate('/login', { replace: true })
  }

  const navItems = links.map(({ to, label, icon: Icon }) => (
    <NavLink
      key={to}
      to={to}
      onClick={() => setMobileOpen(false)}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
          isActive
            ? 'bg-pdv-acento text-white'
            : 'text-pdv-suave hover:bg-pdv-borda hover:text-white'
        )
      }
    >
      <Icon className="w-4 h-4 flex-shrink-0" />
      {label}
    </NavLink>
  ))

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-6 py-5 border-b border-pdv-borda">
        {location?.logo_url ? (
          <img src={location.logo_url} alt="" className="w-11 h-11 rounded-full bg-white object-contain p-0.5 flex-shrink-0" />
        ) : (
          <div className="w-8 h-8 rounded-full bg-pdv-acento flex items-center justify-center flex-shrink-0">
            <span className="text-white font-bold text-sm">
              {(location?.name ?? 'A')[0].toUpperCase()}
            </span>
          </div>
        )}
        <span className="text-white font-semibold text-lg truncate">
          {location?.name ?? 'PDV'}
        </span>
      </div>

      {profile?.role === 'owner' && <LocationSelector />}

      <nav className="flex-1 px-4 py-4 space-y-1" aria-label="Navegação principal">
        {navItems}
      </nav>

      {garcomEnabled ? (
        <div className="flex items-center gap-1 px-4 py-4 border-t border-pdv-borda text-pdv-suave">
          <div className="flex-1 min-w-0 px-2">
            <OfflineIndicator />
          </div>
          {podeConfigurar && (
            <NavLink
              to="/admin/settings"
              onClick={() => setMobileOpen(false)}
              title="Configurações"
              aria-label="Configurações"
              className={({ isActive }) => cn('p-2 rounded-lg transition-colors hover:text-white hover:bg-pdv-borda', isActive && 'text-white bg-pdv-borda')}
            >
              <Settings className="w-4 h-4" />
            </NavLink>
          )}
          <button onClick={handleLogout} title="Sair" aria-label="Sair" className="p-2 rounded-lg transition-colors hover:text-red-400 hover:bg-red-950/20">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      ) : (
      <div className="px-4 py-4 border-t border-pdv-borda">
        <div className="px-3 py-2 mb-2">
          <p className="text-sm text-white font-medium truncate">
            {profile?.display_name || 'Usuário'}
          </p>
          <p className="text-xs text-pdv-suave capitalize">{profile?.role}</p>
        </div>
        <div className="px-3 py-1 mb-1">
          <OfflineIndicator />
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 w-full px-3 py-2 text-sm text-pdv-suave hover:text-red-400 hover:bg-red-950/20 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sair
        </button>
      </div>
      )}
    </div>
  )

  return (
    <div className="flex h-screen bg-pdv-fundo">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-64 flex-col flex-shrink-0 bg-pdv-painel border-r border-pdv-borda">
        {sidebarContent}
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile sidebar drawer */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 bg-pdv-painel border-r border-pdv-borda transition-transform duration-300 md:hidden',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
        aria-label="Menu lateral"
      >
        <button
          onClick={() => setMobileOpen(false)}
          className="absolute top-4 right-4 text-pdv-suave hover:text-white"
          aria-label="Fechar menu"
        >
          <X className="w-5 h-5" />
        </button>
        {sidebarContent}
      </aside>

      {/* Main area */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Mobile header */}
        <header className="md:hidden flex items-center gap-4 px-4 py-3 bg-pdv-painel border-b border-pdv-borda">
          <button
            onClick={() => setMobileOpen(true)}
            className="text-pdv-suave hover:text-white"
            aria-label="Abrir menu"
          >
            <Menu className="w-6 h-6" />
          </button>
          <span className="text-white font-semibold">{location?.name ?? 'PDV'}</span>
        </header>

        <main className="flex-1 overflow-auto">
          <Outlet />
          {garcomEnabled && <ImpressoraDaCozinha />}
        </main>
      </div>
    </div>
  )
}
