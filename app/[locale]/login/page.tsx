'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { ArrowRight, AlertCircle } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const [matricule, setMatricule] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ matricule, password }),
      })

      if (!response.ok) {
        const data = await response.json()
        setError(data.error || 'Login failed')
        return
      }

      const data = await response.json()
      // Store user session/token (this will be enhanced with proper session management)
      localStorage.setItem('user', JSON.stringify(data.user))

      // Redirect based on role
      if (data.user.role === 'admin') {
        router.push('/admin/dashboard')
      } else if (data.user.role === 'instructor') {
        router.push('/instructor/dashboard')
      } else {
        router.push('/student/dashboard')
      }
    } catch (err) {
      console.error('[login] Error:', err)
      setError('An error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="from-background to-background/95 flex min-h-screen items-center justify-center bg-gradient-to-br px-4">
      <div className="w-full max-w-md">
        {/* Login Form */}
        <div className="space-y-8">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold">Connexion</h1>
            <p className="text-muted-foreground">
              Accédez à votre espace alumni KFOKAM48
            </p>
          </div>

          {error && (
            <div className="border-destructive/50 bg-destructive/10 flex items-center gap-3 rounded-lg border p-4">
              <AlertCircle className="text-destructive h-5 w-5 flex-shrink-0" />
              <p className="text-destructive text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="matricule" className="block text-sm font-medium">
                Matricule KFOKAM48
              </label>
              <Input
                id="matricule"
                type="text"
                placeholder="K48B1144"
                value={matricule}
                onChange={e => setMatricule(e.target.value)}
                disabled={isLoading}
                className="h-11"
              />
              <p className="text-muted-foreground text-xs">
                Votre identifiant unique KFOKAM48 (ex: K48B1144)
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="block text-sm font-medium">
                Mot de passe
              </label>
              <PasswordInput
                id="password"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                disabled={isLoading}
                className="h-11"
              />
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={isLoading || !matricule || !password}
              className="w-full gap-2"
            >
              {isLoading ? 'Connexion...' : 'Se connecter'}
              {!isLoading && <ArrowRight className="h-4 w-4" />}
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="border-border/50 w-full border-t" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="bg-background text-muted-foreground px-2">
                Or
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-muted-foreground text-center text-sm">
              Mot de passe oublié?{' '}
              <Link
                href="/reset-password"
                className="text-primary font-medium hover:underline"
              >
                Réinitialiser
              </Link>
            </p>
            <p className="text-muted-foreground text-center text-sm">
              <Link
                href="/"
                className="text-primary font-medium hover:underline"
              >
                ← Retour à l'accueil
              </Link>
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="border-border/50 mt-12 border-t pt-6">
          <p className="text-muted-foreground text-center text-xs">
            Alumni Identity Network
          </p>
        </div>
      </div>
    </div>
  )
}
