'use client'

import { useTransition } from 'react'
import { LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRouter } from '@/i18n/routing'

export function SignOutButton({
  label,
  signOut,
}: {
  label: string
  /** The identity module's sign-out Server Action, passed by the page. */
  signOut: (input: object) => Promise<unknown>
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await signOut({})
          router.replace('/')
          router.refresh()
        })
      }
    >
      <LogOut className="h-4 w-4" aria-hidden="true" />
      {label}
    </Button>
  )
}
