import { NextResponse } from 'next/server'

/** The channel the sign-in window and the 48hub tab that opened it share. */
export const SIGN_IN_CHANNEL = '48hub-sign-in'
/** The name the sign-in window is opened with. */
export const SIGN_IN_WINDOW = '48id-sign-in'

/**
 * The last page of a sign-in made in the 48ID window. It tells the 48hub tab
 * that opened the window where to go (a local path only), then closes the
 * window. When it is not in that window (for instance the browser blocked
 * the window and the sign-in ran in the tab itself), it simply goes there.
 *
 * `when` decides: "popup" always closes, "maybe" closes only when the page
 * runs in the window named SIGN_IN_WINDOW (used when the sign-in could no
 * longer be matched to how it started).
 */
export function signInResultPage(input: {
  to: string
  ok: boolean
  when: 'popup' | 'maybe'
}): NextResponse {
  const to =
    input.to.startsWith('/') && !input.to.startsWith('//') ? input.to : '/'
  const message = JSON.stringify({ type: SIGN_IN_CHANNEL, ok: input.ok, to })
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
  const href = to
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="robots" content="noindex">
<title>48hub</title>
<noscript><meta http-equiv="refresh" content="0;url=${href}"></noscript>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font:15px system-ui,sans-serif;background:#0b0d0a;color:#f4f4f5}a{color:#c6f432}</style>
</head><body><p><a href="${href}">48hub</a></p>
<script>
(function () {
  var message = ${message};
  var inWindow = ${input.when === 'popup' ? 'true' : `window.name === ${JSON.stringify(SIGN_IN_WINDOW)}`};
  if (!inWindow) { location.replace(message.to); return; }
  try { var channel = new BroadcastChannel(${JSON.stringify(SIGN_IN_CHANNEL)}); channel.postMessage(message); channel.close(); } catch (e) {}
  try { if (window.opener) window.opener.postMessage(message, location.origin); } catch (e) {}
  window.close();
  setTimeout(function () { location.replace(message.to); }, 600);
})();
</script>
</body></html>`
  return new NextResponse(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}
