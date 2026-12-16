import 'server-only'

export interface MailMessage {
  to: string
  subject: string
  text: string
}

export type MailResult = { sent: true } | { sent: false; reason: string }

/**
 * Sends a plain-text email through Resend's HTTP API when RESEND_API_KEY
 * and MAIL_FROM are set. Without them (local development, previews) the
 * message is not sent and the call says so, so features keep working.
 *
 * A failed send throws, so an outbox handler retries it later.
 */
export async function sendMail(
  message: MailMessage,
  {
    apiKey = process.env.RESEND_API_KEY,
    from = process.env.MAIL_FROM,
    fetch: fetchImpl = fetch,
  }: { apiKey?: string; from?: string; fetch?: typeof fetch } = {}
): Promise<MailResult> {
  if (!apiKey || !from) {
    console.info(
      `[mail] not sent (no RESEND_API_KEY or MAIL_FROM): ${message.subject}`
    )
    return { sent: false, reason: 'not-configured' }
  }
  const response = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [message.to],
      subject: message.subject,
      text: message.text,
    }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) {
    throw new Error(`Mail provider answered ${response.status}`)
  }
  return { sent: true }
}
