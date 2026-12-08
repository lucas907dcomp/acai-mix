import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { lastBrand } from '@/lib/brand'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { login, isLoading, error } = useAuth()
  const brand = lastBrand()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    await login({ email, password })
  }

  function handleForgotPassword() {
    window.location.href = `https://clrmxqmihemigdmvspzj.supabase.co/auth/v1/recover`
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-pdv-fundo px-4">
      <Card className="w-full max-w-sm border-pdv-borda bg-pdv-painel">
        <CardHeader className="text-center space-y-2">
          <div className="flex justify-center mb-2">
            <div className="w-12 h-12 rounded-full bg-pdv-acento flex items-center justify-center">
              <span className="text-white font-bold text-lg">{brand[0].toUpperCase()}</span>
            </div>
          </div>
          <CardTitle className="text-white text-2xl">{brand}</CardTitle>
          <CardDescription className="text-pdv-suave">
            Entre com suas credenciais para acessar o sistema
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm text-[#e2d9f3]">
                Email
              </label>
              <Input
                id="email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="bg-pdv-fundo border-pdv-borda text-white placeholder:text-pdv-borda2 focus-visible:ring-pdv-acento"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="text-sm text-[#e2d9f3]">
                Senha
              </label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="bg-pdv-fundo border-pdv-borda text-white placeholder:text-pdv-borda2 focus-visible:ring-pdv-acento"
              />
            </div>

            {error && (
              <p className="text-sm text-red-400 bg-red-950/30 border border-red-800/50 rounded-md px-3 py-2">
                {error}
              </p>
            )}

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-pdv-acento hover:bg-pdv-acento2 text-white"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Entrando...
                </span>
              ) : (
                'Entrar'
              )}
            </Button>

            <button
              type="button"
              onClick={handleForgotPassword}
              className="w-full text-sm text-pdv-suave hover:text-[#e2d9f3] transition-colors text-center"
            >
              Esqueci minha senha
            </button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
