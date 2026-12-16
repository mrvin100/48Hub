'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { LogOut, BookOpen, FileText, BarChart3, Settings } from 'lucide-react'
import Link from 'next/link'

interface User {
  id: string
  matricule: string
  firstName: string
  lastName: string
  role: string
  isFirstLogin: boolean
}

export default function StudentDashboard() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const storedUser = localStorage.getItem('user')
    if (!storedUser) {
      router.push('/login')
      return
    }
    setUser(JSON.parse(storedUser))
    setIsLoading(false)
  }, [router])

  const handleLogout = () => {
    localStorage.removeItem('user')
    router.push('/')
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="border-primary mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-t-transparent" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="from-background to-background/95 min-h-screen bg-gradient-to-br">
      {/* Header */}
      <header className="border-border/50 bg-card/50 sticky top-0 z-40 border-b backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/" className="flex items-center gap-2">
                <div className="bg-primary/10 text-primary flex h-8 w-8 items-center justify-center rounded-lg font-mono font-bold">
                  48
                </div>
                <span className="hidden font-mono font-semibold sm:inline">
                  48hub
                </span>
              </Link>
            </div>
            <div className="flex items-center gap-4">
              <span className="hidden text-sm sm:inline">
                <span className="text-muted-foreground">Welcome,</span>{' '}
                <span className="font-medium">{user.firstName}</span>
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleLogout}
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* First Login Banner */}
        {user.isFirstLogin && (
          <div className="mb-8 rounded-xl border border-blue-500/30 bg-blue-500/10 p-4 sm:p-6">
            <h3 className="mb-2 font-semibold text-blue-700 dark:text-blue-400">
              Welcome to 48hub!
            </h3>
            <p className="mb-4 text-sm text-blue-700 dark:text-blue-400">
              This is your first login. Please complete your profile to get
              started.
            </p>
            <Link href="/student/profile">
              <Button size="sm">Complete Your Profile</Button>
            </Link>
          </div>
        )}

        {/* Student Info Card */}
        <div className="border-border/50 bg-card/30 mb-8 rounded-xl border p-6 backdrop-blur-sm">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            <div>
              <p className="text-muted-foreground text-sm">Matricule</p>
              <p className="text-primary mt-1 font-mono text-2xl font-bold">
                {user.matricule}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground text-sm">Name</p>
              <p className="mt-1 text-2xl font-bold">
                {user.firstName} {user.lastName}
              </p>
            </div>
            <div className="sm:text-right">
              <Link href="/student/profile">
                <Button variant="outline">Edit Profile</Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link href="/student/projects">
            <div className="border-border/50 bg-card/30 hover:border-primary/50 hover:bg-card/50 h-full cursor-pointer rounded-xl border p-6 backdrop-blur-sm transition-all">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 text-primary flex h-10 w-10 items-center justify-center rounded-lg">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-muted-foreground text-sm">Projects</p>
                  <p className="font-semibold">View All</p>
                </div>
              </div>
            </div>
          </Link>

          <Link href="/student/submissions">
            <div className="border-border/50 bg-card/30 hover:border-primary/50 hover:bg-card/50 h-full cursor-pointer rounded-xl border p-6 backdrop-blur-sm transition-all">
              <div className="flex items-center gap-3">
                <div className="bg-accent/10 text-accent flex h-10 w-10 items-center justify-center rounded-lg">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-muted-foreground text-sm">Submissions</p>
                  <p className="font-semibold">0 Active</p>
                </div>
              </div>
            </div>
          </Link>

          <Link href="/student/analytics">
            <div className="border-border/50 bg-card/30 hover:border-primary/50 hover:bg-card/50 h-full cursor-pointer rounded-xl border p-6 backdrop-blur-sm transition-all">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10 text-green-500">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-muted-foreground text-sm">Analytics</p>
                  <p className="font-semibold">Progress</p>
                </div>
              </div>
            </div>
          </Link>

          <Link href="/student/settings">
            <div className="border-border/50 bg-card/30 hover:border-primary/50 hover:bg-card/50 h-full cursor-pointer rounded-xl border p-6 backdrop-blur-sm transition-all">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-500/10 text-orange-500">
                  <Settings className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-muted-foreground text-sm">Settings</p>
                  <p className="font-semibold">Preferences</p>
                </div>
              </div>
            </div>
          </Link>
        </div>

        {/* Recent Activity */}
        <div className="border-border/50 bg-card/30 rounded-xl border p-6 backdrop-blur-sm">
          <h2 className="mb-6 text-xl font-bold">Recent Activity</h2>
          <div className="py-12 text-center">
            <p className="text-muted-foreground">No recent activity yet</p>
            <Link href="/student/projects">
              <Button variant="outline" size="sm" className="mt-4">
                Browse Available Projects
              </Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
