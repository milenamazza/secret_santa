// Read-only publication diagnostics. No credentials or account data are requested.
const site = 'https://milenamazza.github.io/secret_santa/'
const api = 'https://api.github.com/repos/milenamazza/secret_santa'
async function get(url) {
  return fetch(url, {
    headers: { 'User-Agent': 'secret-santa-publication-check', 'Cache-Control': 'no-cache' },
    signal: AbortSignal.timeout(15000),
  })
}
const checks = [
  async () => {
    const response = await get(site + '?check=' + Date.now())
    const html = await response.text()
    const src = html.match(/<script[^>]+src=["']([^"']+)["']/)?.[1]
    console.log(JSON.stringify({ check: 'site', status: response.status, asset: src ?? null }))
    if (response.ok && src) {
      const asset = await get(new URL(src, site))
      const js = await asset.text()
      console.log(
        JSON.stringify({
          check: 'published_features',
          status: asset.status,
          sharedCode: js.includes('Ho un codice'),
          deleteEvent: js.includes('Elimina Secret Santa'),
          realBackend: js.includes('xwszbumyiiqvscdlyfbb.supabase.co'),
        }),
      )
    }
  },
  async () => {
    const response = await get(api + '/actions/workflows/deploy.yml/runs?per_page=3')
    const data = await response.json()
    console.log(
      JSON.stringify({
        check: 'deployments',
        status: response.status,
        runs:
          data.workflow_runs?.map(
            ({ id, status, conclusion, head_sha, head_branch, html_url }) => ({
              id,
              status,
              conclusion,
              commit: head_sha.slice(0, 7),
              branch: head_branch,
              url: html_url,
            }),
          ) ?? [],
      }),
    )
  },
]
for (const result of await Promise.allSettled(checks.map((check) => check()))) {
  if (result.status === 'rejected') {
    console.log(JSON.stringify({ networkError: result.reason.cause?.code || result.reason.name }))
    process.exitCode = 1
  }
}
