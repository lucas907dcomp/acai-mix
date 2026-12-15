import { createBrowserRouter } from 'react-router-dom'
import { ProtectedRoute } from './ProtectedRoute'
import { AppLayout } from '@/components/layout/AppLayout'

export const router = createBrowserRouter([
  {
    path: '/',
    lazy: () => import('@/router/RootRedirect').then((m) => ({ Component: m.default })),
  },
  {
    // Cardápio de delivery: público, sem login. Sem id = loja de demonstração.
    path: '/cardapio/:loja?',
    lazy: () => import('@/pages/Cardapio').then((m) => ({ Component: m.default })),
  },
  {
    path: '/login',
    lazy: () => import('@/pages/Login').then((m) => ({ Component: m.default })),
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        // Garçom no celular: tela cheia, sem menu lateral.
        path: '/garcom',
        lazy: () => import('@/pages/Garcom').then((m) => ({ Component: m.default })),
      },
      {
        // Standalone print page — no AppLayout (no sidebar/nav)
        path: '/shift-report',
        lazy: () => import('@/pages/ShiftReport').then((m) => ({ Component: m.default })),
      },
      {
        element: <AppLayout />,
        children: [
          {
            path: '/pos',
            lazy: () => import('@/pages/POS').then((m) => ({ Component: m.default })),
          },
          {
            // Delivery: caixa (staff ou admin) recebe os pedidos do WhatsApp.
            path: '/delivery',
            lazy: () => import('@/pages/Delivery').then((m) => ({ Component: m.default })),
          },
          {
            // Mesas: o que o garçom lançou, comanda e cancelamento.
            path: '/mesas',
            lazy: () => import('@/pages/Mesas').then((m) => ({ Component: m.default })),
          },
          {
            // Atendente (staff) cadastra produto avulso sem ver o resto das configurações.
            path: '/produtos',
            lazy: () => import('@/pages/StaffProducts').then((m) => ({ Component: m.default })),
          },
          {
            // Atendente (staff) também lança consumo; o que é de admin fica escondido na página.
            path: '/employee-consumption',
            lazy: () =>
              import('@/pages/EmployeeConsumption').then((m) => ({ Component: m.default })),
          },
          {
            // EPIC-11 / Story 11.4 — estrito: admin/staff não acessam,
            // nem por URL direta (satisfiesRequiredRole não amplia
            // "owner" para admin/staff, só o inverso).
            element: <ProtectedRoute requiredRole="owner" />,
            children: [
              {
                path: '/ao-vivo',
                lazy: () => import('@/pages/AoVivo').then((m) => ({ Component: m.default })),
              },
              {
                path: '/overview',
                lazy: () => import('@/pages/OwnerOverview').then((m) => ({ Component: m.default })),
              },
            ],
          },
          {
            element: <ProtectedRoute requiredRole="admin" />,
            children: [
              {
                path: '/dashboard',
                lazy: () => import('@/pages/Dashboard').then((m) => ({ Component: m.default })),
              },
              {
                path: '/financeiro',
                lazy: () => import('@/pages/Financeiro').then((m) => ({ Component: m.default })),
              },
              {
                path: '/admin/settings',
                lazy: () =>
                  import('@/pages/AdminSettings').then((m) => ({ Component: m.default })),
              },
              {
                path: '/sales-history',
                lazy: () =>
                  import('@/pages/SalesHistoryPage').then((m) => ({ Component: m.default })),
              },
            ],
          },
        ],
      },
    ],
  },
])
