import type { Actor } from '@/platform/actions'

/** The signed-in alumni, as every module sees them. */
export interface HubActor extends Actor {
  userId: string
  matricule: string
  name: string
  batch: string | null
  /** 48ID roles (ADMIN, STUDENT, ...) followed by 48hub roles (MODERATOR). */
  roles: string[]
}
