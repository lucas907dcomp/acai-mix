import { Navigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'

export default function RootRedirect() {
  const user = useAuthStore((s) => s.user)
  const profile = useAuthStore((s) => s.profile)
  const isLoading = useAuthStore((s) => s.isLoading)

  if (isLoading) {
    return (
      <div className="min-h-screen bg-pdv-fundo flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-pdv-acento border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />
  // EPIC-11 / Story 11.4 — rota /overview (Visão Geral) agora existe.
  if (profile?.role === 'owner') return <Navigate to="/overview" replace />
  if (profile?.role === 'admin') return <Navigate to="/dashboard" replace />
  return <Navigate to="/pos" replace />
}
