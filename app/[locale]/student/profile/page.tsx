'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ArrowLeft, Save } from 'lucide-react'
import Link from 'next/link'

interface User {
  id: string
  matricule: string
  firstName: string
  lastName: string
  isFirstLogin: boolean
}

interface ProfileData {
  specialization: string
  bio: string
  profileImage: string
}

export default function StudentProfile() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<ProfileData>({
    specialization: '',
    bio: '',
    profileImage: '',
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    const storedUser = localStorage.getItem('user')
    if (!storedUser) {
      router.push('/login')
      return
    }
    setUser(JSON.parse(storedUser))
    setIsLoading(false)
  }, [router])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    // This will be implemented with actual API call
    setTimeout(() => {
      setIsSaving(false)
      router.push('/student/dashboard')
    }, 500)
  }

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="border-primary mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-t-transparent" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="from-background to-background/95 min-h-screen bg-gradient-to-br">
      {/* Header */}
      <header className="border-border/50 bg-card/50 sticky top-0 z-40 border-b backdrop-blur-sm">
        <div className="mx-auto max-w-3xl px-4 py-4 sm:px-6">
          <Link href="/student/dashboard">
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="border-border/50 bg-card/30 rounded-xl border p-8 backdrop-blur-sm">
          <div className="space-y-8">
            <div>
              <h1 className="text-3xl font-bold">Profile Settings</h1>
              <p className="text-muted-foreground mt-2">
                Complete your profile to get the most out of 48hub
              </p>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
              {/* Basic Info */}
              <div className="space-y-4">
                <h2 className="text-lg font-semibold">Basic Information</h2>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">First Name</label>
                    <Input
                      type="text"
                      value={user.firstName}
                      disabled
                      className="bg-muted h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Last Name</label>
                    <Input
                      type="text"
                      value={user.lastName}
                      disabled
                      className="bg-muted h-11"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Matricule</label>
                  <Input
                    type="text"
                    value={user.matricule}
                    disabled
                    className="bg-muted h-11 font-mono font-semibold"
                  />
                </div>
              </div>

              {/* Profile Details */}
              <div className="border-border/50 space-y-4 border-t pt-6">
                <h2 className="text-lg font-semibold">Profile Details</h2>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Specialization</label>
                  <Input
                    type="text"
                    placeholder="e.g., Full Stack Development, Data Science"
                    value={profile.specialization}
                    onChange={e =>
                      setProfile({ ...profile, specialization: e.target.value })
                    }
                    className="h-11"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Bio</label>
                  <textarea
                    placeholder="Tell us about yourself..."
                    value={profile.bio}
                    onChange={e =>
                      setProfile({ ...profile, bio: e.target.value })
                    }
                    rows={4}
                    className="border-border/50 bg-background text-foreground placeholder-muted-foreground focus:ring-primary w-full rounded-lg border px-3 py-2 focus:ring-2 focus:outline-none"
                  />
                  <p className="text-muted-foreground text-xs">
                    Max 500 characters
                  </p>
                </div>
              </div>

              {/* Profile Picture */}
              <div className="border-border/50 space-y-4 border-t pt-6">
                <h2 className="text-lg font-semibold">Profile Picture</h2>

                <div className="space-y-3">
                  <div className="border-border/50 bg-muted flex h-32 w-32 items-center justify-center rounded-lg border">
                    <div className="text-center">
                      <p className="text-muted-foreground text-xs">No image</p>
                      <p className="text-muted-foreground text-xs">256x256</p>
                    </div>
                  </div>
                  <Input type="file" accept="image/*" className="h-11" />
                  <p className="text-muted-foreground text-xs">
                    PNG, JPG or GIF (max 5MB)
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="border-border/50 flex gap-3 border-t pt-6">
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 gap-2"
                >
                  <Save className="h-4 w-4" />
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push('/student/dashboard')}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  )
}
