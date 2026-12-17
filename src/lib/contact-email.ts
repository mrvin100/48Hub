/**
 * The address people write to about 48hub (footer, privacy page, structured
 * data). Set NEXT_PUBLIC_CONTACT_EMAIL to change it; it is read at build time.
 */
export const contactEmail = () =>
  process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || 'mailtoteam48@gmail.com'
