'use client'

import { useId, useState, useTransition } from 'react'
import { useTranslations } from 'next-intl'
import { AlertCircle, BadgeCheck, Check, ExternalLink, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Link } from '@/i18n/routing'
import { cn } from '@/lib/utils'
import type { ActionResult } from '@/platform/actions'

type Block =
  | 'headline'
  | 'bio'
  | 'location'
  | 'availability'
  | 'openTo'
  | 'skills'
  | 'links'
type Visibility = 'public' | 'private'

interface FormProfile {
  handle: string
  headline: string | null
  bio: string | null
  city: string | null
  country: string | null
  availability: string | null
  openTo: string[]
  links: Partial<Record<string, string>>
  skills: { slug: string; label: string }[]
  visibility: Record<Block, Visibility>
}

const FIELD_ERRORS = [
  'invalid_handle',
  'handle_taken',
  'invalid_website',
  'invalid_github',
  'invalid_linkedin',
] as const
const FORM_ERRORS = [
  'VALIDATION_ERROR',
  'CONFLICT',
  'RATE_LIMITED',
  'UNAUTHENTICATED',
] as const

type FieldError = (typeof FIELD_ERRORS)[number]
type FormError = (typeof FORM_ERRORS)[number] | 'INTERNAL_ERROR'

const asFieldError = (message: string | undefined): FieldError | null =>
  (FIELD_ERRORS as readonly string[]).includes(message ?? '')
    ? (message as FieldError)
    : null

const asFormError = (code: string): FormError =>
  (FORM_ERRORS as readonly string[]).includes(code)
    ? (code as FormError)
    : 'INTERNAL_ERROR'

export function ProfileForm({
  initial,
  portalUrl,
  identity,
  options,
  save,
}: {
  initial: FormProfile
  /** Where the alumni corrects their 48ID identity, when configured. */
  portalUrl: string | null
  identity: {
    name: string
    matricule: string
    batch: string | null
    specialization: string | null
  }
  options: {
    availabilities: string[]
    openTo: string[]
    linkKinds: string[]
    maxSkills: number
  }
  /** The profiles module's save Server Action, passed by the page. */
  save: (input: unknown) => Promise<ActionResult<{ handle: string }>>
}) {
  const t = useTranslations('Profile')
  const [profile, setProfile] = useState(initial)
  const [skillDraft, setSkillDraft] = useState('')
  const [savedHandle, setSavedHandle] = useState(initial.handle)
  const [justSaved, setJustSaved] = useState(false)
  const [formError, setFormError] = useState<FormError | null>(null)
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<string, FieldError>>
  >({})
  const [pending, startTransition] = useTransition()

  const update = <K extends keyof FormProfile>(
    key: K,
    value: FormProfile[K]
  ) => {
    setProfile(current => ({ ...current, [key]: value }))
    setJustSaved(false)
  }

  const setVisibility = (block: Block, isPublic: boolean) =>
    update('visibility', {
      ...profile.visibility,
      [block]: isPublic ? 'public' : 'private',
    })

  const addSkill = () => {
    const label = skillDraft.trim()
    if (!label || profile.skills.length >= options.maxSkills) return
    const exists = profile.skills.some(
      skill => skill.label.toLowerCase() === label.toLowerCase()
    )
    if (!exists) update('skills', [...profile.skills, { slug: label, label }])
    setSkillDraft('')
  }

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    setFieldErrors({})
    setJustSaved(false)
    startTransition(async () => {
      const result = await save({
        handle: profile.handle,
        headline: profile.headline ?? '',
        bio: profile.bio ?? '',
        city: profile.city ?? '',
        country: profile.country ?? '',
        availability: profile.availability,
        openTo: profile.openTo,
        skills: profile.skills.map(skill => skill.label),
        links: Object.fromEntries(
          options.linkKinds.map(kind => [kind, profile.links[kind] ?? ''])
        ),
        visibility: profile.visibility,
      })
      if (!result.ok) {
        const errors: Partial<Record<string, FieldError>> = {}
        for (const [field, messages] of Object.entries(
          result.error.fieldErrors ?? {}
        )) {
          const known = messages.map(asFieldError).find(Boolean)
          if (!known) continue
          // Link errors arrive under "links"; show each under its own field.
          const key = field === 'links' ? known.replace('invalid_', '') : field
          errors[key] = known
        }
        setFieldErrors(errors)
        setFormError(asFormError(result.error.code))
        return
      }
      setSavedHandle(result.data.handle)
      setJustSaved(true)
    })
  }

  return (
    <form onSubmit={submit} className="mt-10 space-y-6" noValidate>
      <Section title={t('identityTitle')} badge={t('alwaysPublic')}>
        <div className="flex items-start gap-3">
          <BadgeCheck
            className="text-hub-ink mt-0.5 h-5 w-5 shrink-0"
            aria-hidden="true"
          />
          <div>
            <p className="font-medium">{identity.name}</p>
            <p className="text-muted-foreground font-mono text-sm">
              {[identity.matricule, identity.batch, identity.specialization]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <p className="text-muted-foreground mt-2 text-xs">
              {t('identityNote')}
            </p>
            {portalUrl && (
              <a
                href={portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-xs font-medium underline-offset-4 hover:underline"
              >
                {t('openPortal')}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </Section>

      <Section title={t('handle')} badge={t('alwaysPublic')}>
        <Field
          label={t('handle')}
          hint={t('handleHint')}
          error={fieldErrors.handle && t(`errors.${fieldErrors.handle}`)}
          hideLabel
        >
          {id => (
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground font-mono text-sm">
                /alumni/
              </span>
              <Input
                id={id}
                value={profile.handle}
                onChange={event =>
                  update('handle', event.target.value.toLowerCase())
                }
                autoComplete="off"
                spellCheck={false}
                maxLength={40}
                className="font-mono"
                aria-invalid={Boolean(fieldErrors.handle)}
              />
            </div>
          )}
        </Field>
      </Section>

      <Section
        title={t('blocks.headline')}
        visibility={profile.visibility.headline}
        onVisibility={value => setVisibility('headline', value)}
      >
        <Field label={t('blocks.headline')} hideLabel>
          {id => (
            <Input
              id={id}
              value={profile.headline ?? ''}
              onChange={event => update('headline', event.target.value)}
              placeholder={t('headlinePlaceholder')}
              maxLength={120}
            />
          )}
        </Field>
      </Section>

      <Section
        title={t('blocks.bio')}
        visibility={profile.visibility.bio}
        onVisibility={value => setVisibility('bio', value)}
      >
        <Field label={t('blocks.bio')} hideLabel>
          {id => (
            <Textarea
              id={id}
              value={profile.bio ?? ''}
              onChange={event => update('bio', event.target.value)}
              placeholder={t('bioPlaceholder')}
              maxLength={1000}
              rows={5}
            />
          )}
        </Field>
      </Section>

      <Section
        title={t('blocks.location')}
        visibility={profile.visibility.location}
        onVisibility={value => setVisibility('location', value)}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('city')}>
            {id => (
              <Input
                id={id}
                value={profile.city ?? ''}
                onChange={event => update('city', event.target.value)}
                maxLength={80}
                autoComplete="address-level2"
              />
            )}
          </Field>
          <Field label={t('country')}>
            {id => (
              <Input
                id={id}
                value={profile.country ?? ''}
                onChange={event => update('country', event.target.value)}
                maxLength={80}
                autoComplete="country-name"
              />
            )}
          </Field>
        </div>
      </Section>

      <Section
        title={t('blocks.availability')}
        visibility={profile.visibility.availability}
        onVisibility={value => setVisibility('availability', value)}
      >
        <fieldset>
          <legend className="sr-only">{t('blocks.availability')}</legend>
          <div className="flex flex-wrap gap-2">
            {[null, ...options.availabilities].map(value => (
              <Chip
                key={value ?? 'none'}
                type="radio"
                name="availability"
                checked={profile.availability === value}
                onChange={() => update('availability', value)}
                accent={value === 'open'}
              >
                {t(`availabilityOptions.${value ?? 'none'}`)}
              </Chip>
            ))}
          </div>
        </fieldset>
      </Section>

      <Section
        title={t('blocks.openTo')}
        visibility={profile.visibility.openTo}
        onVisibility={value => setVisibility('openTo', value)}
      >
        <fieldset>
          <legend className="sr-only">{t('blocks.openTo')}</legend>
          <div className="flex flex-wrap gap-2">
            {options.openTo.map(value => (
              <Chip
                key={value}
                type="checkbox"
                name="openTo"
                checked={profile.openTo.includes(value)}
                onChange={checked =>
                  update(
                    'openTo',
                    checked
                      ? [...profile.openTo, value]
                      : profile.openTo.filter(item => item !== value)
                  )
                }
              >
                {t(`openToOptions.${value}`)}
              </Chip>
            ))}
          </div>
        </fieldset>
      </Section>

      <Section
        title={t('blocks.skills')}
        visibility={profile.visibility.skills}
        onVisibility={value => setVisibility('skills', value)}
        badge={t('skillsCount', {
          count: profile.skills.length,
          max: options.maxSkills,
        })}
      >
        {profile.skills.length > 0 && (
          <ul className="mb-3 flex flex-wrap gap-2">
            {profile.skills.map(skill => (
              <li
                key={skill.label}
                className="border-border flex items-center gap-1 rounded-sm border border-dashed py-1 pr-1 pl-2 font-mono text-xs"
              >
                {skill.label}
                <button
                  type="button"
                  onClick={() =>
                    update(
                      'skills',
                      profile.skills.filter(item => item.label !== skill.label)
                    )
                  }
                  className="hover:bg-muted rounded-sm p-0.5"
                  aria-label={t('removeSkill', { skill: skill.label })}
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <Field label={t('blocks.skills')} hideLabel>
          {id => (
            <div className="flex gap-2">
              <Input
                id={id}
                value={skillDraft}
                onChange={event => setSkillDraft(event.target.value)}
                onKeyDown={event => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    addSkill()
                  }
                }}
                placeholder={t('skillsPlaceholder')}
                maxLength={40}
                disabled={profile.skills.length >= options.maxSkills}
              />
              <Button
                type="button"
                variant="outline"
                onClick={addSkill}
                disabled={
                  !skillDraft.trim() ||
                  profile.skills.length >= options.maxSkills
                }
              >
                {t('addSkill')}
              </Button>
            </div>
          )}
        </Field>
      </Section>

      <Section
        title={t('blocks.links')}
        visibility={profile.visibility.links}
        onVisibility={value => setVisibility('links', value)}
      >
        <div className="space-y-4">
          {options.linkKinds.map(kind => (
            <Field
              key={kind}
              label={t(`links.${kind}`)}
              error={fieldErrors[kind] && t(`errors.${fieldErrors[kind]}`)}
            >
              {id => (
                <Input
                  id={id}
                  type="url"
                  inputMode="url"
                  value={profile.links[kind] ?? ''}
                  onChange={event =>
                    update('links', {
                      ...profile.links,
                      [kind]: event.target.value,
                    })
                  }
                  placeholder={
                    kind === 'github'
                      ? 'https://github.com/…'
                      : kind === 'linkedin'
                        ? 'https://linkedin.com/in/…'
                        : 'https://'
                  }
                  maxLength={200}
                  aria-invalid={Boolean(fieldErrors[kind])}
                />
              )}
            </Field>
          ))}
        </div>
      </Section>

      <div className="bg-background/90 border-border sticky bottom-4 flex flex-wrap items-center gap-4 rounded-lg border border-dashed p-4 backdrop-blur">
        <Button
          type="submit"
          disabled={pending}
          className="bg-hub text-hub-foreground hover:bg-hub/90"
        >
          {pending ? t('saving') : t('save')}
        </Button>
        {justSaved && (
          <p role="status" className="flex items-center gap-1 text-sm">
            <Check className="text-hub-ink h-4 w-4" aria-hidden="true" />
            {t('saved')}
          </p>
        )}
        {formError && (
          <p
            role="alert"
            className="text-destructive flex items-center gap-1 text-sm"
          >
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            {t(`errors.${formError}`)}
          </p>
        )}
        {savedHandle && (
          <Link
            href={`/alumni/${savedHandle}`}
            className="text-muted-foreground hover:text-foreground ml-auto flex items-center gap-1 text-sm underline-offset-4 hover:underline"
          >
            {t('viewPublic')}
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </form>
  )
}

function Section({
  title,
  badge,
  visibility,
  onVisibility,
  children,
}: {
  title: string
  badge?: string
  visibility?: Visibility
  onVisibility?: (isPublic: boolean) => void
  children: React.ReactNode
}) {
  const t = useTranslations('Profile')
  const switchId = useId()
  const isPublic = visibility === 'public'
  return (
    <section className="border-border bg-background/80 rounded-lg border border-dashed p-5 backdrop-blur-sm">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="font-mono text-xs tracking-widest uppercase">{title}</h2>
        <div className="flex items-center gap-3">
          {badge && (
            <span className="text-muted-foreground font-mono text-xs">
              {badge}
            </span>
          )}
          {visibility && onVisibility && (
            <label
              htmlFor={switchId}
              className="flex cursor-pointer items-center gap-2"
            >
              <span
                className={cn(
                  'font-mono text-xs',
                  isPublic ? 'text-foreground' : 'text-muted-foreground'
                )}
                aria-hidden="true"
              >
                {isPublic ? t('public') : t('private')}
              </span>
              <input
                id={switchId}
                type="checkbox"
                role="switch"
                checked={isPublic}
                onChange={event => onVisibility(event.target.checked)}
                aria-label={t('visibilityLabel', { block: title })}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  'relative h-5 w-9 rounded-full border transition-colors',
                  'peer-focus-visible:ring-ring/50 peer-focus-visible:ring-[3px]',
                  isPublic ? 'bg-hub border-hub' : 'bg-muted border-border'
                )}
              >
                <span
                  className={cn(
                    'absolute top-0.5 h-3.5 w-3.5 rounded-sm transition-all',
                    isPublic
                      ? 'bg-hub-foreground left-[18px]'
                      : 'bg-muted-foreground left-0.5'
                  )}
                />
              </span>
            </label>
          )}
        </div>
      </div>
      {children}
    </section>
  )
}

function Field({
  label,
  hint,
  error,
  hideLabel,
  children,
}: {
  label: string
  hint?: string
  error?: string | false
  hideLabel?: boolean
  children: (id: string) => React.ReactNode
}) {
  const id = useId()
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className={cn('text-sm font-medium', hideLabel && 'sr-only')}
      >
        {label}
      </label>
      {children(id)}
      {hint && !error && (
        <p className="text-muted-foreground text-xs">{hint}</p>
      )}
      {error && (
        <p role="alert" className="text-destructive text-xs">
          {error}
        </p>
      )}
    </div>
  )
}

function Chip({
  type,
  name,
  checked,
  onChange,
  accent,
  children,
}: {
  type: 'radio' | 'checkbox'
  name: string
  checked: boolean
  onChange: (checked: boolean) => void
  accent?: boolean
  children: React.ReactNode
}) {
  return (
    <label
      className={cn(
        'has-[:focus-visible]:ring-ring/50 cursor-pointer rounded-sm border px-3 py-1.5 font-mono text-xs transition-colors has-[:focus-visible]:ring-[3px]',
        checked
          ? accent
            ? 'bg-hub text-hub-foreground border-hub'
            : 'bg-foreground text-background border-foreground'
          : 'border-border text-muted-foreground hover:text-foreground border-dashed'
      )}
    >
      <input
        type={type}
        name={name}
        checked={checked}
        onChange={event => onChange(event.target.checked)}
        className="sr-only"
      />
      {children}
    </label>
  )
}
