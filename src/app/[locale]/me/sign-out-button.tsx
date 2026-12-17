'use client'

import { useTransition } from 'react'
import { LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRouter } from '@/i18n/routing'
import type { ActionResult } from '@/platform/actions'

type SignOutResult = ActionResult<{
  status: 'signed-out'
  redirectTo: string | null
}>

export function SignOutButton({
  label,
  signOut,
}: {
  label: string
  /** The identity module's sign-out Server Action, passed by the page. */
  signOut: (input: object) => Promise<SignOutResult>
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await signOut({})
          const redirectTo = result.ok ? result.data.redirectTo : null
          if (redirectTo) {
            // 48ID ends its own session too, then sends the browser home.
            window.location.assign(redirectTo)
            return
          }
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
