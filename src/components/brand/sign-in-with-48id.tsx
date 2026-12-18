'use client'

import { useEffect, useRef, useState } from 'react'
import { FortyEightIdMark } from './forty-eight-id-mark'
import { cn } from '@/lib/utils'

const CHANNEL = '48hub-sign-in'
const WINDOW_NAME = '48id-sign-in'

type SignInMessage = { type: string; ok: boolean; to: string }

export function isLocalPath(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !value.startsWith('/\\')
  )
}

/** A message from the sign-in window, with a local path to go to. */
export function isSignInMessage(data: unknown): data is SignInMessage {
  const message = data as SignInMessage | null
  return message?.type === CHANNEL && isLocalPath(message.to)
}

/** A centered window, like other "Sign in with" buttons. */
function windowFeatures(): string {
  const width = 480
  const height = 680
  const left = Math.max(0, window.screenX + (window.outerWidth - width) / 2)
  const top = Math.max(0, window.screenY + (window.outerHeight - height) / 2)
  return `popup=yes,width=${width},height=${height},left=${Math.round(left)},top=${Math.round(top)}`
}

/**
 * "Sign in with 48ID": opens the 48ID page in its own window and, once the
 * person has signed in there, the window closes and this tab goes on to the
 * page they asked for. If the browser blocks the window, or without
 * JavaScript, the link takes the whole tab to 48ID as before.
 */
export function SignInWith48Id({
  href,
  label,
  waitingLabel,
  fallbackLabel,
  className,
}: {
  /** The sign-in route for the whole tab. */
  href: string
  label: string
  waitingLabel: string
  fallbackLabel: string
  className?: string
}) {
  const [waiting, setWaiting] = useState(false)
  const popupRef = useRef<Window | null>(null)

  useEffect(() => {
    const done = (data: unknown) => {
      if (!isSignInMessage(data)) return
      popupRef.current = null
      setWaiting(false)
      window.location.assign(data.to)
    }
    let channel: BroadcastChannel | null = null
    try {
      channel = new BroadcastChannel(CHANNEL)
      channel.onmessage = event => done(event.data)
    } catch {
      channel = null
    }
    const onMessage = (event: MessageEvent) => {
      if (event.origin === window.location.origin) done(event.data)
    }
    window.addEventListener('message', onMessage)
    return () => {
      channel?.close()
      window.removeEventListener('message', onMessage)
    }
  }, [])

  useEffect(() => {
    if (!waiting) return
    // The person closed the window without finishing.
    const timer = window.setInterval(() => {
      if (!popupRef.current || popupRef.current.closed) {
        popupRef.current = null
        setWaiting(false)
      }
    }, 500)
    return () => window.clearInterval(timer)
  }, [waiting])

  const open = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0)
      return
    const popupUrl = `${href}${href.includes('?') ? '&' : '?'}mode=popup`
    const popup = window.open(popupUrl, WINDOW_NAME, windowFeatures())
    if (!popup) return // Blocked: let the link take the whole tab.
    event.preventDefault()
    popup.focus()
    popupRef.current = popup
    setWaiting(true)
  }

  return (
    <div className="space-y-2">
      <a
        href={href}
        onClick={open}
        aria-busy={waiting || undefined}
        className={cn(
          'group sign-in-48id relative isolate inline-flex h-12 w-full items-center justify-center gap-3 overflow-hidden rounded-lg bg-[#0b0d0a] px-5 font-semibold text-zinc-50 shadow-sm ring-1 ring-black/10 transition outline-none',
          'hover:shadow-[0_0_0_3px_rgba(198,244,50,0.45)] focus-visible:ring-2 focus-visible:ring-[#c6f432] focus-visible:ring-offset-2 dark:ring-white/10',
          className
        )}
      >
        <span
          aria-hidden="true"
          className="sign-in-48id-sheen pointer-events-none absolute inset-0 -z-10"
        />
        <FortyEightIdMark
          className={cn(
            'h-7 w-7 rounded-md ring-1 ring-white/15 transition-transform group-hover:scale-110',
            waiting && 'sign-in-48id-pulse'
          )}
        />
        <span>{waiting ? waitingLabel : label}</span>
        <span
          aria-hidden="true"
          className="h-2 w-2 rounded-full bg-[#c6f432] shadow-[0_0_10px_#c6f432]"
        />
      </a>
      {waiting && (
        <p className="text-muted-foreground text-center text-xs">
          <a href={href} className="underline underline-offset-2">
            {fallbackLabel}
          </a>
        </p>
      )}
    </div>
  )
}
