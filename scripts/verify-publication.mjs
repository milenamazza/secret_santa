// Check what visitors receive, rather than only trusting the deployment status.
const site = process.env.SITE_URL || 'https://milenamazza.github.io/secret_santa/'
const expected = process.env.GITHUB_SHA
let last = 'Nessuna risposta dal sito.'
let verified = false
for (let attempt = 0; attempt < 30; attempt++) {
  try {
    const url = new URL(site)
    url.searchParams.set('_elfi_verify', String(Date.now()))
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(10000) })
    const html = await response.text()
    const build = html.match(/<meta\s+name="app-build"\s+content="([^"]+)"/)?.[1]
    const entry = html.match(/<script\b[^>]*\bsrc=["']([^"']+)["']/)?.[1]
    if (
      response.ok &&
      html.length >= 200 &&
      html.includes('elfi:ready') &&
      entry &&
      (!expected || build === expected)
    ) {
      const asset = await fetch(new URL(entry, site), {
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
      })
      if (asset.ok && (await asset.arrayBuffer()).byteLength > 0) {
        console.log(`Sito verificato: pagina e JavaScript disponibili, versione ${build}.`)
        verified = true
        break
      }
    }
    last = `HTTP ${response.status}, HTML ${Buffer.byteLength(html)} byte, versione ${build || 'assente'}.`
  } catch (error) {
    last = error.cause?.code || error.name
  }
  console.log(`Attesa aggiornamento Pages (${attempt + 1}/30): ${last}`)
  if (attempt < 29) await new Promise((resolve) => setTimeout(resolve, 5000))
}
if (!verified) throw new Error(`La versione pubblicata non è stata verificata: ${last}`)
