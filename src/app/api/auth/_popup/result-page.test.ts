import { describe, expect, it } from 'vitest'
import { signInResultPage } from './result-page'

describe('sign-in window result page', () => {
  it('tells the opening tab where to go, then closes the window', async () => {
    const res = signInResultPage({ to: '/fr/me', ok: true, when: 'popup' })
    const html = await res.text()
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(html).toContain('"to":"/fr/me"')
    expect(html).toContain('BroadcastChannel("48hub-sign-in")')
    expect(html).toContain('window.close()')
    expect(html).toContain('var inWindow = true')
  })

  it('only closes when it really runs in the 48ID window when unsure', async () => {
    const html = await signInResultPage({
      to: '/login?error=expired',
      ok: false,
      when: 'maybe',
    }).text()
    expect(html).toContain('window.name === "48id-sign-in"')
  })

  it('never sends the tab to another site', async () => {
    const html = await signInResultPage({
      to: '//evil.example',
      ok: true,
      when: 'popup',
    }).text()
    expect(html).not.toContain('evil.example')
    expect(html).toContain('"to":"/"')
  })

  it('cannot be broken out of its script', async () => {
    const html = await signInResultPage({
      to: '/x</script><script>alert(1)</script>',
      ok: true,
      when: 'popup',
    }).text()
    expect(html).not.toContain('</script><script>alert(1)')
  })
})
